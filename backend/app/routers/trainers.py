from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.crud import generic
from app.database import get_db
from app.deps import get_current_user
from app.models.trainer import Trainer
from app.schemas.trainer import TrainerIn, TrainerOut, TrainerStudents
from app.services.trainer_students import trainer_students

router = APIRouter(prefix="/api/trainers", tags=["trainers"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[TrainerOut])
def list_trainers(db: Session = Depends(get_db)):
    return generic.list_all(db, Trainer)


@router.get("/{item_id}", response_model=TrainerOut)
def get_trainer(item_id: int, db: Session = Depends(get_db)):
    return generic.get_or_404(db, Trainer, item_id)


@router.get("/{item_id}/students", response_model=TrainerStudents)
def list_students(item_id: int, db: Session = Depends(get_db)):
    generic.get_or_404(db, Trainer, item_id)
    return trainer_students(db, item_id)


@router.post("", response_model=TrainerOut, status_code=201)
def create_trainer(payload: TrainerIn, db: Session = Depends(get_db)):
    return generic.create(db, Trainer, payload.model_dump())


@router.put("/{item_id}", response_model=TrainerOut)
def update_trainer(item_id: int, payload: TrainerIn, db: Session = Depends(get_db)):
    item = generic.get_or_404(db, Trainer, item_id)
    return generic.update_partial(db, item, payload.model_dump(exclude_unset=True))


@router.delete("/{item_id}")
def delete_trainer(item_id: int, db: Session = Depends(get_db)):
    return {"deleted": generic.delete(db, Trainer, item_id)}
