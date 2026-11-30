"""create deals pipeline table

Revision ID: 0005
Revises: 0004
Create Date: 2026-11-30
"""
from typing import Sequence, Union
import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: Union[str, None] = "0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.create_table(
        "deals",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("lead_id", sa.Integer(), sa.ForeignKey("leads.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("property_id", sa.Integer(), sa.ForeignKey("properties.id", ondelete="SET NULL"), nullable=True),
        sa.Column("value", sa.Numeric(14, 2), nullable=False),
        sa.Column("stage", sa.String(24), nullable=False, server_default="qualification"),
        sa.Column("expected_close_date", sa.Date(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("assigned_to_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("created_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    for name, cols in [("ix_deals_title", ["title"]), ("ix_deals_lead_id", ["lead_id"]), ("ix_deals_property_id", ["property_id"]), ("ix_deals_stage", ["stage"]), ("ix_deals_assigned_to_id", ["assigned_to_id"]), ("ix_deals_stage_status", ["stage", "status"])]:
        if name == "ix_deals_stage_status":
            continue
        op.create_index(name, "deals", cols)
    op.create_index("ix_deals_stage_status", "deals", ["stage", "value"])

def downgrade() -> None:
    op.drop_index("ix_deals_stage_status", table_name="deals")
    op.drop_index("ix_deals_assigned_to_id", table_name="deals")
    op.drop_index("ix_deals_stage", table_name="deals")
    op.drop_index("ix_deals_property_id", table_name="deals")
    op.drop_index("ix_deals_lead_id", table_name="deals")
    op.drop_index("ix_deals_title", table_name="deals")
    op.drop_table("deals")
