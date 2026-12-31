from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.deps import get_current_user
from app.models.lead import Lead, LeadMessage
from app.schemas.lead import BotStatus, LeadDetail, LeadMessageOut, LeadOut, LeadReply, LeadUpdate
from app.services import lead_bot_runner, lead_bot_webhook, telegram

router = APIRouter(prefix="/api/leads", tags=["leads"], dependencies=[Depends(get_current_user)])


def _get(db: Session, lead_id: int) -> Lead:
    lead = db.get(Lead, lead_id)
    if not lead:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Lead not found")
    return lead


def _mark_contacted(lead: Lead) -> None:
    if lead.stage in ("New", "Lost"):
        lead.stage = "Contacted"
    lead.contacted_at = lead.contacted_at or datetime.now(timezone.utc)


@router.get("", response_model=list[LeadOut])
def list_leads(db: Session = Depends(get_db)):
    return db.query(Lead).order_by(Lead.needs_reply.desc(), Lead.id.desc()).all()


@router.get("/bot", response_model=BotStatus)
def bot_status(request: Request):
    configured = bool(settings.telegram_bot_token)
    if configured and settings.serverless:
        return BotStatus(configured=True, hosted=True, **lead_bot_webhook.status(request.url.hostname))
    return BotStatus(configured=configured, hosted=settings.serverless, **lead_bot_runner.status)


@router.post("/bot/connect", response_model=BotStatus)
def connect_bot(request: Request):
    """Ask Telegram to send the bot's messages to this site."""
    if not settings.serverless or not settings.telegram_bot_token:
        raise HTTPException(status.HTTP_409_CONFLICT, "The bot can only be connected here on the live site")
    try:
        lead_bot_webhook.connect(request.url.hostname)
    except telegram.TelegramError as err:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Telegram did not connect the bot. {err}") from None
    return bot_status(request)


@router.get("/{lead_id}", response_model=LeadDetail)
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    return _get(db, lead_id)


@router.patch("/{lead_id}", response_model=LeadOut)
def update_lead(lead_id: int, payload: LeadUpdate, db: Session = Depends(get_db)):
    lead = _get(db, lead_id)
    if payload.stage:
        if lead.stage == "Customer":
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "This lead is already a customer")
        if payload.stage == "Contacted":
            _mark_contacted(lead)
        lead.stage = payload.stage
    if payload.notes is not None:
        lead.notes = payload.notes
    db.commit()
    return lead


@router.post("/{lead_id}/messages", response_model=LeadMessageOut, status_code=201)
def reply(lead_id: int, payload: LeadReply, db: Session = Depends(get_db)):
    """Send a message from staff to the lead's Telegram."""
    lead = _get(db, lead_id)
    text = payload.text.strip()
    if not text:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Write a message first")
    if not settings.telegram_bot_token:
        raise HTTPException(status.HTTP_409_CONFLICT, "The Telegram bot is not connected")
    try:
        telegram.send_message(lead.telegram_chat_id, text)
    except telegram.TelegramError as err:
        reason = "They may have blocked the bot." if err.code == 403 else "Please try again."
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Telegram did not deliver this message. {reason}") from None
    message = LeadMessage(lead_id=lead.id, sender="staff", text=text)
    db.add(message)
    lead.needs_reply = False
    _mark_contacted(lead)
    db.commit()
    return message


@router.delete("/{lead_id}")
def delete_lead(lead_id: int, db: Session = Depends(get_db)):
    lead = db.get(Lead, lead_id)
    if not lead:
        return {"deleted": 0}
    db.delete(lead)
    db.commit()
    return {"deleted": 1}
