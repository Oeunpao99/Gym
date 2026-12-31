from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import CurrentUser, get_current_user
from app.models.member import Member
from app.models.purchase import Purchase
from app.schemas.purchase import PurchaseIn, PurchaseOut
from app.services.purchases import sell_package

router = APIRouter(prefix="/api/purchases", tags=["purchases"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[PurchaseOut])
def list_purchases(
    member_id: int | None = None,
    limit: int = Query(200, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    query = db.query(Purchase)
    if member_id is not None:
        query = query.filter(Purchase.member_id == member_id)
    return query.order_by(Purchase.purchased_at.desc(), Purchase.id.desc()).limit(limit).all()


@router.get("/{purchase_id}", response_model=PurchaseOut)
def get_purchase(purchase_id: int, db: Session = Depends(get_db)):
    purchase = db.get(Purchase, purchase_id)
    if not purchase:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Invoice not found")
    return purchase


@router.post("", response_model=PurchaseOut, status_code=201)
def create_purchase(
    payload: PurchaseIn, db: Session = Depends(get_db), user: CurrentUser = Depends(get_current_user)
):
    member = db.query(Member).filter(Member.id == payload.member_id).with_for_update(of=Member).first()
    if not member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    purchase = sell_package(
        db, member, payload.package, payload.promotion_id, payload.payment_method, user.name
    )
    db.commit()
    return purchase
