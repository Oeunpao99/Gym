"""Runs the Telegram bot in a background thread, by asking Telegram for new messages.

This needs no public address, so it works on a laptop too. Run only one backend process per bot.
"""

from __future__ import annotations

import logging
import threading
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal
from app.models.lead import Lead, LeadMessage
from app.services import telegram
from app.services.lead_bot import handle_message, hours_text, menu_keyboard, say

logger = logging.getLogger("uvicorn.error")

POLL_SECONDS = 25
PROFILE_AGE = timedelta(days=1)
status: dict = {"connected": False, "username": None, "error": None}


def _update_profile(db: Session, lead: Lead) -> None:
    """Copy the photo, bio and username that this person lets the bot see."""
    try:
        chat = telegram.call("getChat", {"chat_id": lead.telegram_chat_id})
        photo = chat.get("photo")
        lead.photo_url = telegram.download_photo(photo["small_file_id"]) if photo else None
        lead.bio = (chat.get("bio") or "")[:255] or None
        lead.telegram_username = chat.get("username")
    except telegram.TelegramError as err:
        logger.warning("Telegram bot: a profile could not be read: %s", err)
    # Also after a failure, so that a blocked bot does not ask again on every message.
    lead.profile_checked_at = datetime.now(timezone.utc)
    db.commit()


def _update_missing_profiles() -> None:
    with SessionLocal() as db:
        for lead in db.query(Lead).filter(Lead.profile_checked_at.is_(None)).all():
            _update_profile(db, lead)


def process(update: dict) -> None:
    message = update.get("message")
    if not message:
        return
    with SessionLocal() as db:
        result = handle_message(db, message)
        # Saved before replying, so an answer is never lost when Telegram is slow.
        db.commit()
        if not result:
            return
        lead, replies = result
        for text, keyboard in replies:
            telegram.send_message(lead.telegram_chat_id, text, keyboard)
            db.add(LeadMessage(lead_id=lead.id, sender="bot", text=text))
            db.commit()
        # Last, so that it never delays the answer.
        if not lead.profile_checked_at or datetime.now(timezone.utc) - lead.profile_checked_at > PROFILE_AGE:
            _update_profile(db, lead)


def _run() -> None:
    offset = None
    while True:
        try:
            if not status["username"]:
                status["username"] = telegram.call("getMe")["username"]
                logger.info("Telegram bot @%s is running", status["username"])
                try:
                    _update_missing_profiles()
                except Exception:
                    logger.exception("Telegram bot: the profiles could not be updated")
            payload = {"timeout": POLL_SECONDS, "allowed_updates": ["message"]}
            if offset is not None:
                payload["offset"] = offset
            updates = telegram.call("getUpdates", payload, timeout=POLL_SECONDS + 10)
            status.update(connected=True, error=None)
        except telegram.TelegramError as err:
            status.update(connected=False, error=str(err))
            if err.code in (401, 404):
                status["error"] = "Telegram did not accept the bot token"
                logger.error("Telegram bot stopped: the token was not accepted")
                return
            logger.warning("Telegram bot: %s", err)
            time.sleep(5)
            continue
        for update in updates:
            offset = update["update_id"] + 1
            try:
                process(update)
            except Exception:
                logger.exception("Telegram bot: one message could not be handled")


def start() -> None:
    # The bot needs one process that keeps running, which serverless hosting does not have.
    # There lead_bot_webhook is used instead.
    if settings.telegram_bot_token and not settings.serverless:
        threading.Thread(target=_run, name="telegram-bot", daemon=True).start()


def welcome_member(lead_id: int) -> None:
    """Tell a lead in Telegram that they are a member now."""
    if not settings.telegram_bot_token:
        return
    with SessionLocal() as db:
        lead = db.get(Lead, lead_id)
        if not lead or not lead.member:
            return
        hours = hours_text(lead.member.minutes_left, lead.language)
        text = say(lead, "member", name=lead.member.name, code=lead.member.member_code, hours=hours)
        try:
            telegram.send_message(lead.telegram_chat_id, text, menu_keyboard(lead))
        except telegram.TelegramError as err:
            logger.warning("Telegram bot: the welcome message was not sent: %s", err)
            return
        db.add(LeadMessage(lead_id=lead.id, sender="bot", text=text))
        db.commit()
