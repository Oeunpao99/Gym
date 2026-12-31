from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.services.reports import build_summary

router = APIRouter(prefix="/api/reports", tags=["reports"], dependencies=[Depends(get_current_user)])


@router.get("/summary")
def reports_summary(db: Session = Depends(get_db)):
    return build_summary(db, None)
