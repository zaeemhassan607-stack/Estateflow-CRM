from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.contact import Contact
from app.models.deal import Deal
from app.models.lead import Lead
from app.models.task import TaskItem
from app.models.user import User
from app.schemas.task import TaskCreate, TaskRead, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["Tasks & Follow-ups"])


def validate_links(db: Session, payload, current_user: User) -> int:
    for model, field, label in [(Lead, "lead_id", "Lead"), (Contact, "contact_id", "Contact"), (Deal, "deal_id", "Deal")]:
        value = getattr(payload, field)
        if value is not None and db.get(model, value) is None:
            raise HTTPException(status_code=400, detail=f"Selected {label.lower()} does not exist")
    assignee_id = payload.assigned_to_id or current_user.id
    assignee = db.get(User, assignee_id)
    if assignee is None or not assignee.is_active:
        raise HTTPException(status_code=400, detail="Assigned agent does not exist or is inactive")
    return assignee_id


@router.get("", response_model=list[TaskRead])
def list_tasks(
    search: str | None = Query(default=None, max_length=100),
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = None,
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user),
):
    statement = select(TaskItem).order_by(TaskItem.due_date.asc().nullslast(), TaskItem.created_at.desc())
    if search:
        term = f"%{search.strip()}%"
        statement = statement.where(or_(TaskItem.title.ilike(term), TaskItem.description.ilike(term)))
    if status_filter:
        if status_filter not in {"pending", "in_progress", "completed", "cancelled"}:
            raise HTTPException(status_code=400, detail="Invalid task status")
        statement = statement.where(TaskItem.status == status_filter)
    if priority:
        if priority not in {"low", "medium", "high", "urgent"}:
            raise HTTPException(status_code=400, detail="Invalid task priority")
        statement = statement.where(TaskItem.priority == priority)
    return db.scalars(statement).all()


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    assigned_to_id = validate_links(db, payload, current_user)
    data = payload.model_dump(exclude={"assigned_to_id"})
    task = TaskItem(**data, assigned_to_id=assigned_to_id, created_by_id=current_user.id)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.get("/{task_id}", response_model=TaskRead)
def get_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.get(TaskItem, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/{task_id}", response_model=TaskRead)
def update_task(task_id: int, payload: TaskUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.get(TaskItem, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    assigned_to_id = validate_links(db, payload, current_user)
    for key, value in payload.model_dump(exclude={"assigned_to_id"}).items():
        setattr(task, key, value)
    task.assigned_to_id = assigned_to_id
    db.commit()
    db.refresh(task)
    return task


@router.patch("/{task_id}/status", response_model=TaskRead)
def update_task_status(task_id: int, status_value: str = Query(..., alias="status"), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if status_value not in {"pending", "in_progress", "completed", "cancelled"}:
        raise HTTPException(status_code=400, detail="Invalid task status")
    task = db.get(TaskItem, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = status_value
    db.commit()
    db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.get(TaskItem, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()
    return None
