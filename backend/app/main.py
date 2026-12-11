from fastapi import FastAPI
from app.routers.auth_router import auth_router

app = FastAPI(
    title="Event Ticket Booking API",
    version="1.0.0"
)

app.include_router(auth_router)