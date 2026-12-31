from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models.member import Member
from app.services.csv_export import build_members_csv

router = APIRouter(prefix="/api/export", tags=["export"], dependencies=[Depends(get_current_user)])


@router.get("/members.csv")
def export_members_csv(db: Session = Depends(get_db)):
    members = db.query(Member).order_by(Member.id.desc()).all()
    csv_content = build_members_csv(members)
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="gym-members-backup.csv"'},
    )
