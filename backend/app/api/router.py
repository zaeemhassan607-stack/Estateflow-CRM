from fastapi import APIRouter

from app.api.routers import auth, health, properties, leads, contacts, deals, appointments, tasks, analytics, team, admin

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(properties.router)
api_router.include_router(leads.router)
api_router.include_router(contacts.router)
api_router.include_router(deals.router)

api_router.include_router(appointments.router)
api_router.include_router(tasks.router)
api_router.include_router(analytics.router)
api_router.include_router(team.router)
api_router.include_router(admin.router)
