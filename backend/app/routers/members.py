from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import CurrentUser, get_current_user
from app.models.approval import Approval
from app.models.checkin import Checkin
from app.models.lead import Lead
from app.models.member import Member
from app.models.renewal import Renewal
from app.models.trainer import Trainer
from app.schemas.member import MemberCreate, MemberOut, MemberUpdate
from app.services.dates import today
from app.services.hours import LOW_MINUTES
from app.services.lead_bot_runner import welcome_member
from app.services.lifecycle import to_member_out
from app.services.member_codes import make_member_code
from app.services.purchases import sell_package

router = APIRouter(prefix="/api/members", tags=["members"], dependencies=[Depends(get_current_user)])


def _check_trainer(db: Session, trainer_id: int | None) -> None:
    if trainer_id is not None and not db.get(Trainer, trainer_id):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Trainer not found")


@router.get("", response_model=list[MemberOut])
def list_members(
    branch: str | None = None,
    status_filter: str | None = Query(None, alias="status"),
    membership_type: str | None = None,
    search: str | None = None,
    limit: int | None = Query(None, ge=1, le=5000),
    db: Session = Depends(get_db),
):
    query = db.query(Member)
    if branch:
        query = query.filter(Member.branch == branch)
    if membership_type:
        query = query.filter(Member.membership_type == membership_type)
    if status_filter == "Active":
        query = query.filter(or_(Member.minutes_left.is_(None), Member.minutes_left > 0))
    elif status_filter == "Low hours":
        query = query.filter(Member.minutes_left > 0, Member.minutes_left <= LOW_MINUTES)
    elif status_filter == "No hours":
        query = query.filter(Member.minutes_left <= 0)
    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(
                Member.name.ilike(like),
                Member.email.ilike(like),
                Member.phone.ilike(like),
                Member.member_code.ilike(like),
            )
        )
    members = query.order_by(Member.id.desc()).limit(limit).all()
    return [to_member_out(m) for m in members]


@router.get("/code/{code}", response_model=MemberOut)
def get_member_by_code(code: str, db: Session = Depends(get_db)):
    member = db.query(Member).filter(Member.member_code.ilike(code)).first()
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    return to_member_out(member)


@router.get("/{member_id}", response_model=MemberOut)
def get_member(member_id: int, db: Session = Depends(get_db)):
    member = db.get(Member, member_id)
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    return to_member_out(member)


@router.post("", response_model=MemberOut, status_code=201)
def create_member(
    payload: MemberCreate,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(get_current_user),
):
    """Register a member together with the first package they buy."""
    _check_trainer(db, payload.trainer_id)
    lead = None
    if payload.lead_id is not None:
        lead = db.query(Lead).filter(Lead.id == payload.lead_id).with_for_update(of=Lead).first()
        if not lead:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Lead not found")
        if lead.member_id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "This lead is already a member")
    member = Member(
        member_code=payload.member_code or f"NEW-{uuid4().hex[:12]}",
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        membership_type=payload.membership_type,
        join_date=payload.join_date or today(),
        remarks=payload.remarks,
        photo_url=payload.photo_url,
        branch=payload.branch,
        trainer_id=payload.trainer_id,
        minutes_left=0,
    )
    db.add(member)
    db.flush()
    if not payload.member_code:
        member.member_code = make_member_code(member.id)
    sell_package(db, member, payload.membership_type, payload.promotion_id, payload.payment_method, user.name)
    if lead:
        lead.member_id = member.id
        lead.stage = "Customer"
        lead.converted_at = datetime.now(timezone.utc)
        lead.needs_reply = False
        # After the response, so that a slow Telegram never holds up the front desk.
        background.add_task(welcome_member, lead.id)
    db.commit()
    db.refresh(member)
    return to_member_out(member)


@router.put("/{member_id}", response_model=MemberOut)
def update_member(
    member_id: int,
    payload: MemberUpdate,
    db: Session = Depends(get_db),
    _user: CurrentUser = Depends(get_current_user),
):
    member = db.get(Member, member_id)
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    changes = payload.model_dump(exclude_unset=True)
    _check_trainer(db, changes.get("trainer_id"))
    for key, value in changes.items():
        setattr(member, key, value)
    db.commit()
    db.refresh(member)
    return to_member_out(member)


@router.delete("/{member_id}")
def delete_member(member_id: int, db: Session = Depends(get_db), _user: CurrentUser = Depends(get_current_user)):
    member = db.get(Member, member_id)
    if not member:
        return {"deleted": 0}
    # These logs keep the member's code, and only lose the link. Visits are deleted by the database.
    for log in (Checkin, Approval, Renewal):
        db.query(log).filter(log.member_id == member_id).update({log.member_id: None}, synchronize_session=False)
    db.delete(member)
    db.commit()
    return {"deleted": 1}
