from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user
from app.models.checkin import Checkin
from app.models.member import Member
from app.models.visit import Visit
from app.schemas.visit import CheckInRequest, CheckOutRequest, VisitLookup, VisitOut
from app.services.access import member_scan_status
from app.services.branch_utils import normalize_branch_name
from app.services.lifecycle import to_member_out
from app.services.scan_parser import find_member_by_scan_code
from app.services.sse import broadcast
from app.services.tv_payload import build_tv_payload

router = APIRouter(prefix="/api/visits", tags=["visits"], dependencies=[Depends(get_current_user)])


def _visit_out(visit: Visit) -> VisitOut:
    member = visit.member
    return VisitOut(
        id=visit.id,
        member_id=visit.member_id,
        member_name=member.name,
        member_code=member.member_code,
        photo_url=member.photo_url,
        branch=visit.branch,
        checked_in_at=visit.checked_in_at,
        checked_out_at=visit.checked_out_at,
        minutes_used=visit.minutes_used,
        minutes_left=member.minutes_left,
    )


def _open_visit(db: Session, member_id: int) -> Visit | None:
    return db.query(Visit).filter(Visit.member_id == member_id, Visit.checked_out_at.is_(None)).first()


@router.get("", response_model=list[VisitOut])
def list_visits(
    active: bool = False,
    member_id: int | None = None,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(Visit).options(joinedload(Visit.member))
    if member_id is not None:
        query = query.filter(Visit.member_id == member_id)
    if active:
        # Everyone inside, never truncated: a missing person could not be checked out.
        visits = query.filter(Visit.checked_out_at.is_(None)).order_by(Visit.checked_in_at.desc()).all()
    else:
        visits = query.order_by(Visit.checked_in_at.desc()).limit(limit).all()
    return [_visit_out(v) for v in visits]


@router.get("/lookup", response_model=VisitLookup)
def lookup(code: str, db: Session = Depends(get_db)):
    member, _code = find_member_by_scan_code(db, code)
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    visit = _open_visit(db, member.id)
    can_check_in, _result, message = member_scan_status(member.minutes_left)
    return VisitLookup(
        member=to_member_out(member),
        open_visit=_visit_out(visit) if visit else None,
        can_check_in=can_check_in and visit is None,
        message="Already checked in." if visit else message,
    )


@router.post("/check-in", response_model=VisitOut, status_code=201)
async def check_in(payload: CheckInRequest, db: Session = Depends(get_db)):
    member = db.get(Member, payload.member_id)
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    allowed, _result, message = member_scan_status(member.minutes_left)
    if not allowed:
        raise HTTPException(status.HTTP_409_CONFLICT, message)

    now = datetime.now(timezone.utc)
    branch = normalize_branch_name(payload.branch)
    visit = Visit(member_id=member.id, trainer_id=member.trainer_id, branch=branch, checked_in_at=now)
    # Also logged as a scan, which feeds the dashboard and the branch TV.
    checkin = Checkin(
        member_id=member.id,
        member_code=member.member_code,
        scanned_at=now,
        branch=branch,
        result="allowed",
        notes=message,
    )
    db.add_all([visit, checkin])
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Already checked in.") from None

    tv_payload = build_tv_payload(checkin.id, member, member.member_code, now, branch, "allowed", message)
    await broadcast(branch, "scan", tv_payload.model_dump(mode="json"))
    return _visit_out(visit)


@router.post("/{visit_id}/check-out", response_model=VisitOut)
def check_out(visit_id: int, payload: CheckOutRequest, db: Session = Depends(get_db)):
    # Locked so two simultaneous check-outs cannot both deduct the time.
    visit = db.query(Visit).filter(Visit.id == visit_id).with_for_update().first()
    if not visit:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Visit not found")
    if visit.checked_out_at:
        raise HTTPException(status.HTTP_409_CONFLICT, "Already checked out.")

    now = datetime.now(timezone.utc)
    left_at = payload.checked_out_at or now
    if left_at > now:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Leaving time cannot be in the future.")
    if left_at < visit.checked_in_at:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Leaving time cannot be before the check-in.")

    visit.checked_out_at = left_at
    visit.minutes_used = int((left_at - visit.checked_in_at).total_seconds() // 60)
    # Computed in SQL so a package sold at the same moment is not overwritten. Null
    # (unlimited) stays null, and going below zero records time owed.
    db.query(Member).filter(Member.id == visit.member_id).update(
        {Member.minutes_left: Member.minutes_left - visit.minutes_used}, synchronize_session=False
    )
    db.commit()
    return _visit_out(visit)
