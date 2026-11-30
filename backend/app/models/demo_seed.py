from sqlalchemy import DateTime, Index, Integer, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class DemoSeedRecord(Base):
    """Registry of every row created by the demo-data seeder.

    The seeder never touches existing tables' schema. It remembers which rows it created here, so that
    - re-running the seeder can detect (entity, seed_key) already exists -> no duplicates, and
    - removal deletes ONLY these rows and can never touch real records.
    """

    __tablename__ = "demo_seed_records"
    __table_args__ = (
        UniqueConstraint("entity", "seed_key", name="uq_demo_seed_entity_key"),
        UniqueConstraint("entity", "record_id", name="uq_demo_seed_entity_record"),
        Index("ix_demo_seed_records_entity", "entity"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    entity: Mapped[str] = mapped_column(String(20), nullable=False)
    seed_key: Mapped[str] = mapped_column(String(40), nullable=False)
    record_id: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
