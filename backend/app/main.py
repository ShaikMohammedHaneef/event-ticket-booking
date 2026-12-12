import app.models
from app.db.database import Base, engine

from fastapi import FastAPI
from app.routers.auth_router import auth_router
from app.routers.user_router import user_router
from app.routers.admin_router import admin_router
from app.routers.event_router import event_router
from app.routers.booking_router import booking_router



app = FastAPI(
    title="Event Ticket Booking API",
    version="1.0.0"
)

@app.get("/")
def health_check():
    return {"status": "ok"}

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(admin_router)
app.include_router(event_router)
app.include_router(booking_router)


@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(bind=engine)