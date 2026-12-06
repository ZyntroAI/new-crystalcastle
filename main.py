#!/usr/bin/env python3
"""
🏰 New CrystalCastle — FastAPI Application
Repository: https://github.com/ZyntroAI/new-crystalcastle
Run: uvicorn main:app --reload
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from datetime import datetime
import os
import time

__version__ = "0.1.0"
__author__ = "ZyntroAI"


# ==========================================
# 🔄 Lifespan — Startup & Shutdown
# ==========================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Run on app startup and shutdown"""
    # ✅ Startup
    print("🚀 กำลังเริ่มระบบ New CrystalCastle...")
    
    # Create required directories
    required_dirs = ["logs", "data"]
    for dir_name in required_dirs:
        os.makedirs(dir_name, exist_ok=True)
    
    print(f"✅ ระบบพร้อมใช้งาน — เวอร์ชัน {__version__}")
    yield
    
    # 🧹 Shutdown
    print("👋 กำลังปิดระบบ...")
    # Close DB/Redis connections here
    print("✅ ปิดระบบเรียบร้อยแล้ว")


# ==========================================
# 🚀 Create FastAPI App
# ==========================================
app = FastAPI(
    title="New CrystalCastle API",
    description="🏰 ระบบบริการหลังบ้านสำหรับ New CrystalCastle",
    version=__version__,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
    contact={
        "name": "ZyntroAI",
        "url": "https://github.com/ZyntroAI/new-crystalcastle"
    }
)


# ==========================================
# 🔒 CORS Configuration
# ==========================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],  # Add your production domain later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# 📊 Middleware — Response Headers
# ==========================================
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.perf_counter()
    response = await call_next(request)
    process_time = time.perf_counter() - start_time
    response.headers["X-Process-Time"] = f"{process_time:.4f}"
    response.headers["X-Version"] = __version__
    return response


# ==========================================
# 🛡️ Global Error Handler
# ==========================================
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "timestamp": datetime.now().isoformat(),
            "error": "Internal Server Error",
            "message": str(exc),
            "path": request.url.path,
            "version": __version__
        }
    )


# ==========================================
# ✅ Health Check Endpoints
# ==========================================
@app.get("/", tags=["System"])
async def root():
    """Root — API info"""
    return {
        "name": "New CrystalCastle API",
        "version": __version__,
        "status": "running",
        "docs": "/docs",
        "timestamp": datetime.now().isoformat()
    }


@app.get("/health", tags=["System"])
async def health_check():
    """Health check — app is alive"""
    return {
        "status": "healthy",
        "version": __version__,
        "timestamp": datetime.now().isoformat()
    }


@app.get("/ready", tags=["System"])
async def readiness_check():
    """Readiness probe — Kubernetes/Docker"""
    return {"status": "ready"}


# ==========================================
# 📌 Add Your Routers Here
# ==========================================
# from api.v1 import users, items
# app.include_router(users.router, prefix="/api/v1/users", tags=["Users"])
# app.include_router(items.router, prefix="/api/v1/items", tags=["Items"])


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # Disable in production
        log_level="info"
    )
