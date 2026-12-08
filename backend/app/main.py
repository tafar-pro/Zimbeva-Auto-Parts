
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import products, admin


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for Zimbeva Auto Parts",
    version="1.0.0"
)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"]
)


# Register API routers

app.include_router(
    products.router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    admin.router,
    prefix=settings.API_V1_PREFIX
)


@app.get("/")
def home():
    return {
        "message": "Welcome to Zimbeva Auto Parts API",
        "status": "running",
        "version": "1.0.0"
    }


@app.get("/api/v1/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Zimbeva Auto Parts"
    }
