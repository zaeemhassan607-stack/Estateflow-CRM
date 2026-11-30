import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.routers.team import require_admin  # same admin check the Team module uses
from app.db.session import get_db
from app.models.user import User
from app.schemas.admin import DemoDataStatus, DemoRemoveResult, DemoSeedResult
from app.services import demo_seeder

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/admin", tags=["Admin"])


def _summary(counts: dict[str, int]) -> str:
    return ", ".join(f"{n} {name}" for name, n in counts.items())


@router.get("/seed-demo-data", response_model=DemoDataStatus)
def demo_data_status(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    """Admin only: how many demo records currently exist per module."""
    return demo_seeder.get_status(db)


@router.post("/seed-demo-data", response_model=DemoSeedResult)
def seed_demo_data(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    """Admin only: insert Pakistani demo data. Safe to run repeatedly (existing demo rows are skipped)."""
    try:
        result = demo_seeder.seed_demo_data(db, admin)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Demo data seeding failed")
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Demo data seeding failed. No changes were saved.")
    if result["total_inserted"] == 0:
        message = "Demo data already exists. Nothing new was inserted."
    else:
        message = f"Demo data added: {_summary(result['inserted'])}."
    return {**result, "message": message}


@router.delete("/seed-demo-data", response_model=DemoRemoveResult)
def remove_demo_data(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    """Admin only: delete ONLY the records created by the seeder. Real records are never touched."""
    try:
        result = demo_seeder.remove_demo_data(db)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Demo data removal failed")
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Demo data removal failed. No changes were saved.")
    if result["total_removed"] == 0 and result["total_kept"] == 0:
        message = "No demo data found. Nothing was removed."
    else:
        message = f"Demo data removed: {_summary(result['removed'])}."
        if result["total_kept"]:
            message += (f" {result['total_kept']} demo record(s) were kept because real records still "
                        "reference them.")
    return {**result, "message": message}
