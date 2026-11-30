"""create demo_seed_records registry table

Revision ID: 0008
Revises: 0007
Create Date: 2026-11-30
"""
from typing import Sequence, Union
import sqlalchemy as sa
from alembic import op

revision: str = "0008"
down_revision: Union[str, None] = "0007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "demo_seed_records",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("entity", sa.String(20), nullable=False),
        sa.Column("seed_key", sa.String(40), nullable=False),
        sa.Column("record_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("entity", "seed_key", name="uq_demo_seed_entity_key"),
        sa.UniqueConstraint("entity", "record_id", name="uq_demo_seed_entity_record"),
    )
    op.create_index("ix_demo_seed_records_entity", "demo_seed_records", ["entity"])


def downgrade() -> None:
    op.drop_index("ix_demo_seed_records_entity", table_name="demo_seed_records")
    op.drop_table("demo_seed_records")
