"""create tasks table

Revision ID: 0007
Revises: 0006
Create Date: 2026-11-30
"""
from typing import Sequence, Union
import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: Union[str, None] = "0006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "tasks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="pending"),
        sa.Column("priority", sa.String(20), nullable=False, server_default="medium"),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("lead_id", sa.Integer(), sa.ForeignKey("leads.id", ondelete="SET NULL"), nullable=True),
        sa.Column("contact_id", sa.Integer(), sa.ForeignKey("contacts.id", ondelete="SET NULL"), nullable=True),
        sa.Column("deal_id", sa.Integer(), sa.ForeignKey("deals.id", ondelete="SET NULL"), nullable=True),
        sa.Column("assigned_to_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("created_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    for name, col in [
        ("ix_tasks_id", "id"), ("ix_tasks_title", "title"), ("ix_tasks_status", "status"),
        ("ix_tasks_priority", "priority"), ("ix_tasks_due_date", "due_date"),
        ("ix_tasks_lead_id", "lead_id"), ("ix_tasks_contact_id", "contact_id"),
        ("ix_tasks_deal_id", "deal_id"), ("ix_tasks_assigned_to_id", "assigned_to_id"),
    ]:
        op.create_index(name, "tasks", [col])
    op.create_index("ix_tasks_status_due_date", "tasks", ["status", "due_date"])


def downgrade() -> None:
    op.drop_index("ix_tasks_status_due_date", table_name="tasks")
    for name in ["ix_tasks_assigned_to_id", "ix_tasks_deal_id", "ix_tasks_contact_id", "ix_tasks_lead_id", "ix_tasks_due_date", "ix_tasks_priority", "ix_tasks_status", "ix_tasks_title", "ix_tasks_id"]:
        op.drop_index(name, table_name="tasks")
    op.drop_table("tasks")
