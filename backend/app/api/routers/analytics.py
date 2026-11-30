
from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.appointment import Appointment
from app.models.deal import Deal
from app.models.lead import Lead
from app.models.property import Property
from app.models.task import TaskItem
from app.models.user import User


router = APIRouter(
    prefix="/analytics",
    tags=["Analytics & Reports"],
)


def _range(start_date: date | None, end_date: date | None):
    start = (
        datetime.combine(start_date, time.min, tzinfo=timezone.utc)
        if start_date else None
    )

    end = (
        datetime.combine(
            end_date + timedelta(days=1),
            time.min,
            tzinfo=timezone.utc,
        )
        if end_date else None
    )

    return start, end


def _apply_created_range(statement, model, start, end):
    if start is not None:
        statement = statement.where(model.created_at >= start)

    if end is not None:
        statement = statement.where(model.created_at < end)

    return statement


def _performance_dates(period: str):
    today = datetime.now(timezone.utc).date()

    if period == "7d":
        return today - timedelta(days=6), today + timedelta(days=1), "day"

    if period == "30d":
        return today - timedelta(days=29), today + timedelta(days=1), "day"

    if period == "1y":
        month_index = today.year * 12 + today.month - 1 - 11
        start = date(
            month_index // 12,
            month_index % 12 + 1,
            1,
        )
        return start, today + timedelta(days=1), "month"

    # Current month + previous 5 months
    month_index = today.year * 12 + today.month - 1 - 5

    start = date(
        month_index // 12,
        month_index % 12 + 1,
        1,
    )

    return start, today + timedelta(days=1), "month"


def _performance_buckets(start_date, end_date, granularity):
    buckets = []
    current = start_date

    if granularity == "day":
        while current < end_date:
            buckets.append(current)
            current += timedelta(days=1)

    else:
        current = date(start_date.year, start_date.month, 1)

        while current < end_date:
            buckets.append(current)

            if current.month == 12:
                current = date(current.year + 1, 1, 1)
            else:
                current = date(current.year, current.month + 1, 1)

    return buckets


def _bucket_date(value, granularity):
    if isinstance(value, datetime):
        result = value.date()

        if granularity == "month":
            return result.replace(day=1)

        return result

    return value


def _performance_data(db: Session, period: str):
    start_date, end_date, granularity = _performance_dates(period)

    start_dt = datetime.combine(
        start_date,
        time.min,
        tzinfo=timezone.utc,
    )

    end_dt = datetime.combine(
        end_date,
        time.min,
        tzinfo=timezone.utc,
    )

    buckets = _performance_buckets(
        start_date,
        end_date,
        granularity,
    )

    data = {
        bucket: {
            "label": (
                bucket.strftime("%d %b")
                if granularity == "day"
                else bucket.strftime("%b %y")
            ),
            "revenue": 0.0,
            "deals": 0,
            "leads": 0,
        }
        for bucket in buckets
    }

    def grouped_query(model, aggregate, *conditions):
        bucket_column = func.date_trunc(
            granularity,
            model.created_at,
        )

        statement = (
            select(
                bucket_column.label("bucket"),
                aggregate,
            )
            .where(
                model.created_at >= start_dt,
                model.created_at < end_dt,
                *conditions,
            )
            .group_by(bucket_column)
            .order_by(bucket_column)
        )

        return db.execute(statement).all()

    # REVENUE: only won deals
    revenue_rows = grouped_query(
        Deal,
        func.coalesce(func.sum(Deal.value), 0).label("revenue"),
        Deal.stage == "won",
    )

    for row in revenue_rows:
        bucket = _bucket_date(row[0], granularity)

        if bucket in data:
            data[bucket]["revenue"] = round(
                float(row[1] or 0),
                2,
            )

    # DEALS: all deals created during the selected period
    deal_rows = grouped_query(
        Deal,
        func.count(Deal.id).label("deals"),
    )

    for row in deal_rows:
        bucket = _bucket_date(row[0], granularity)

        if bucket in data:
            data[bucket]["deals"] = int(row[1] or 0)

    # LEADS: all leads created during the selected period
    lead_rows = grouped_query(
        Lead,
        func.count(Lead.id).label("leads"),
    )

    for row in lead_rows:
        bucket = _bucket_date(row[0], granularity)

        if bucket in data:
            data[bucket]["leads"] = int(row[1] or 0)

    return {
        "period": period,
        "granularity": granularity,
        "data": list(data.values()),
    }


@router.get("/overview")
def analytics_overview(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    period: str = Query(
        default="6m",
        pattern="^(7d|30d|6m|1y)$",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date must be on or before end date",
        )

    start, end = _range(start_date, end_date)

    def count(model, *conditions):
        statement = select(func.count(model.id))

        statement = _apply_created_range(
            statement,
            model,
            start,
            end,
        )

        if conditions:
            statement = statement.where(*conditions)

        return int(db.scalar(statement) or 0)

    # PROPERTIES
    property_total = count(Property)

    property_available = count(
        Property,
        Property.status == "available",
    )

    # LEADS
    lead_total = count(Lead)

    lead_active = count(
        Lead,
        Lead.status.in_([
            "new",
            "contacted",
            "qualified",
        ]),
    )

    lead_converted = count(
        Lead,
        Lead.status == "converted",
    )

    lead_status_rows = db.execute(
        _apply_created_range(
            select(
                Lead.status,
                func.count(Lead.id),
            ).group_by(Lead.status),
            Lead,
            start,
            end,
        )
    ).all()

    lead_source_rows = db.execute(
        _apply_created_range(
            select(
                Lead.source,
                func.count(Lead.id),
            ).group_by(Lead.source),
            Lead,
            start,
            end,
        )
    ).all()

    # DEALS
    deal_rows = db.execute(
        _apply_created_range(
            select(
                Deal.stage,
                func.count(Deal.id),
                func.coalesce(func.sum(Deal.value), 0),
            ).group_by(Deal.stage),
            Deal,
            start,
            end,
        )
    ).all()

    deal_total = sum(
        int(row[1])
        for row in deal_rows
    )

    deals_in_progress = sum(
        int(row[1])
        for row in deal_rows
        if row[0] not in {"won", "lost"}
    )

    pipeline_value = sum(
        float(row[2] or 0)
        for row in deal_rows
        if row[0] not in {"won", "lost"}
    )

    won_value = sum(
        float(row[2] or 0)
        for row in deal_rows
        if row[0] == "won"
    )

    # TASKS
    task_total = count(TaskItem)

    task_completed = count(
        TaskItem,
        TaskItem.status == "completed",
    )

    task_overdue = int(
        db.scalar(
            select(func.count(TaskItem.id)).where(
                TaskItem.status.notin_([
                    "completed",
                    "cancelled",
                ]),
                TaskItem.due_date < date.today(),
            )
        ) or 0
    )

    # APPOINTMENTS
    appointment_total = count(Appointment)

    appointment_upcoming = int(
        db.scalar(
            select(func.count(Appointment.id)).where(
                Appointment.status == "scheduled",
                Appointment.starts_at >= datetime.now(timezone.utc),
            )
        ) or 0
    )

    # LEADS BY AGENT
    agent_rows = db.execute(
        _apply_created_range(
            select(
                User.full_name,
                func.count(Lead.id),
            )
            .join(
                Lead,
                Lead.assigned_to_id == User.id,
            )
            .group_by(
                User.id,
                User.full_name,
            )
            .order_by(
                func.count(Lead.id).desc(),
            ),
            Lead,
            start,
            end,
        )
    ).all()

    # PERFORMANCE GRAPH
    performance = _performance_data(
        db,
        period,
    )

    return {
        "period": {
            "start_date": (
                start_date.isoformat()
                if start_date else None
            ),
            "end_date": (
                end_date.isoformat()
                if end_date else None
            ),
        },

        "summary": {
            "properties_total": property_total,
            "properties_available": property_available,

            "leads_total": lead_total,
            "leads_active": lead_active,
            "leads_converted": lead_converted,

            "deals_total": deal_total,
            "deals_in_progress": deals_in_progress,

            "lead_conversion_rate": (
                round(
                    (lead_converted / lead_total) * 100,
                    1,
                )
                if lead_total else 0
            ),

            "pipeline_value": round(
                pipeline_value,
                2,
            ),

            "won_value": round(
                won_value,
                2,
            ),

            "tasks_total": task_total,
            "tasks_completed": task_completed,
            "tasks_overdue": task_overdue,

            "appointments_total": appointment_total,
            "appointments_upcoming": appointment_upcoming,
        },

        "performance": performance,

        "leads_by_status": [
            {
                "name": str(row[0]).replace("_", " ").title(),
                "count": int(row[1]),
            }
            for row in lead_status_rows
        ],

        "leads_by_source": [
            {
                "name": str(row[0]).replace("_", " ").title(),
                "count": int(row[1]),
            }
            for row in lead_source_rows
        ],

        "deals_by_stage": [
            {
                "name": str(row[0]).replace("_", " ").title(),
                "count": int(row[1]),
                "value": round(float(row[2] or 0), 2),
            }
            for row in deal_rows
        ],

        "leads_by_agent": [
            {
                "name": row[0],
                "leads": int(row[1]),
            }
            for row in agent_rows
        ],
    }
