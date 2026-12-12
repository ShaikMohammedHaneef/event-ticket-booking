from fastapi import FastAPI
from app.routers.auth_router import auth_router
from app.routers.user_router import user_router
from app.routers.admin_router import admin_router

app = FastAPI(
    title="Event Ticket Booking API",
    version="1.0.0"
)

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(admin_router)