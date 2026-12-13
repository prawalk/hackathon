import base64
import os
import tempfile
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Dict, List, Optional
from urllib.parse import parse_qsl, urlencode

import httpx
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from jose import JWTError, jwt
from kindwise import CropHealthApi
from passlib.context import CryptContext
from pydantic import BaseModel, Field

load_dotenv()
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
)
from sqlalchemy.orm import Session, declarative_base, relationship, sessionmaker

# [GROUP 1: DATABASE ENGINE & ORM MODELS]
# Contribution: Persists users, crop listings, trade bids, wholesale rates, and AI diagnosis logs in PostgreSQL or SQLite.

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "agripulse-national-exchange-secret-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 48

DATABASE_URL = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")

if DATABASE_URL:
    # Force psycopg2 driver for SQLAlchemy + Neon
    if DATABASE_URL.startswith("postgres://"):
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
    elif DATABASE_URL.startswith("postgresql+psycopg://"):
        DATABASE_URL = DATABASE_URL.replace("postgresql+psycopg://", "postgresql+psycopg2://", 1)
    elif DATABASE_URL.startswith("postgresql://"):
        DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)

    # Neon requires SSL connections
    if "sslmode=" not in DATABASE_URL:
        separator = "&" if "?" in DATABASE_URL else "?"
        DATABASE_URL = f"{DATABASE_URL}{separator}sslmode=require"

    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300,
    )
else:
    # Local fallback only when running without DATABASE_URL
    sqlite_path = (
        str(Path(tempfile.gettempdir()) / "agripulse.db")
        if os.getenv("VERCEL")
        else "./agripulse.db"
    )
    engine = create_engine(
        f"sqlite:///{sqlite_path}",
        connect_args={"check_same_thread": False},
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

pwd_context = CryptContext(schemes=["pbkdf2_sha256", "bcrypt"], deprecated="auto")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    organization_name = Column(String(180), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)  # 'farmer' | 'buyer'
    district = Column(String(80), nullable=False)
    citizenship_or_pan_verified = Column(Boolean, default=True, nullable=False)
    phone = Column(String(40), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    listings = relationship("CropListing", back_populates="farmer")
    offers = relationship("TradeOffer", back_populates="buyer")
    diagnoses = relationship("AIDiagnosis", back_populates="farmer")


class CropListing(Base):
    __tablename__ = "crop_listings"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    crop_name = Column(String(80), nullable=False, index=True)
    variety = Column(String(100), nullable=False)
    quantity_kg = Column(Float, nullable=False)
    asking_price_npr = Column(Float, nullable=False)
    harvest_date = Column(String(40), nullable=False)
    quality_grade = Column(String(40), nullable=False)  # 'Grade A' | 'Export' | 'Standard'
    district = Column(String(80), nullable=False, index=True)
    image_data = Column(Text, nullable=True)
    status = Column(String(20), default="active", nullable=False)  # 'active' | 'sold' | 'cancelled'
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    farmer = relationship("User", back_populates="listings")
    offers = relationship("TradeOffer", back_populates="listing")


class TradeOffer(Base):
    __tablename__ = "trade_offers"

    id = Column(Integer, primary_key=True, index=True)
    listing_id = Column(Integer, ForeignKey("crop_listings.id"), nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    offered_price_npr = Column(Float, nullable=False)
    quantity_kg = Column(Float, nullable=False)
    transport_included = Column(Boolean, default=False, nullable=False)
    status = Column(String(20), default="pending", nullable=False)  # 'pending' | 'accepted' | 'rejected'
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    listing = relationship("CropListing", back_populates="offers")
    buyer = relationship("User", back_populates="offers")


class MarketPrice(Base):
    __tablename__ = "market_prices"

    id = Column(Integer, primary_key=True, index=True)
    crop_name = Column(String(80), nullable=False, index=True)
    hub_name = Column(String(100), nullable=False)
    min_price_npr = Column(Float, nullable=False)
    max_price_npr = Column(Float, nullable=False)
    modal_price_npr = Column(Float, nullable=False)
    demand_index = Column(String(30), nullable=False)  # 'High' | 'Moderate' | 'Surplus'
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class AIDiagnosis(Base):
    __tablename__ = "ai_diagnoses"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    crop_name = Column(String(80), nullable=False)
    detected_condition = Column(String(140), nullable=False)
    confidence_score = Column(Float, nullable=False)
    severity = Column(String(40), nullable=False)
    treatment_plan = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    farmer = relationship("User", back_populates="diagnoses")


class MillSlot(Base):
    __tablename__ = "mill_slots"

    id = Column(Integer, primary_key=True, index=True)
    slot_code = Column(String(20), unique=True, index=True, nullable=False)
    hub = Column(String(80), nullable=False, index=True)
    facility = Column(String(160), nullable=False)
    day = Column(String(40), nullable=False)
    window = Column(String(60), nullable=False)
    capacity_mt = Column(Float, nullable=False)
    booked_mt = Column(Float, default=0.0, nullable=False)

    bookings = relationship("MillBooking", back_populates="slot")


class MillBooking(Base):
    __tablename__ = "mill_bookings"

    id = Column(Integer, primary_key=True, index=True)
    slot_id = Column(Integer, ForeignKey("mill_slots.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    farmer_name = Column(String(120), nullable=False)
    district = Column(String(80), nullable=False)
    quantity_mt = Column(Float, nullable=False)
    status = Column(String(20), default="confirmed", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    slot = relationship("MillSlot", back_populates="bookings")


# [GROUP 2: AGRICULTURAL REFERENCE DATA & DATABASE SEEDING]
# Contribution: Supplies Nepali district weather, hub spoilage data, mill slots, and initial demo accounts/listings on first boot.

DISTRICT_COORDS = {
    "Chitwan": (27.5291, 84.3542),
    "Jhapa": (26.6456, 87.8937),
    "Morang": (26.6745, 87.4608),
    "Rupandehi": (27.6264, 83.3789),
    "Kathmandu": (27.7172, 85.3240),
    "Kavre": (27.6194, 85.5611),
    "Kaski": (28.2096, 83.9856),
}

_WEATHER_CACHE: Dict[str, dict] = {}
_WEATHER_CACHE_TTL = 1800  # 30-minute Open-Meteo cache per district

HUB_LOGISTICS = {
    "Kalimati": {"district": "Kathmandu", "distance_factor": 1.25, "cold_chain": True},
    "Chitwan": {"district": "Chitwan", "distance_factor": 0.65, "cold_chain": True},
    "Jhapa": {"district": "Jhapa", "distance_factor": 1.35, "cold_chain": False},
    "Biratnagar": {"district": "Morang", "distance_factor": 1.15, "cold_chain": True},
    "Pokhara": {"district": "Kaski", "distance_factor": 1.05, "cold_chain": True},
}

DISTRICT_WEATHER = {
    "Chitwan": {
        "temp_c": 31,
        "status": "green",
        "verdict_en": "CLEAR 3-DRY-DAY WINDOW — Safe for Field Harvest & Natural Sun-Drying",
        "verdict_ne": "३ सुक्खा दिनको सुरक्षित समय — आजै बाली काटेर सुकाउन उपयुक्त",
        "days": [
            {"day": "Day 1", "temp_c": 31, "humidity": 48, "rain_pct": 10, "dry": True},
            {"day": "Day 2", "temp_c": 32, "humidity": 46, "rain_pct": 5, "dry": True},
            {"day": "Day 3", "temp_c": 30, "humidity": 52, "rain_pct": 15, "dry": True},
            {"day": "Day 4", "temp_c": 28, "humidity": 66, "rain_pct": 35, "dry": False},
            {"day": "Day 5", "temp_c": 26, "humidity": 74, "rain_pct": 45, "dry": False},
        ],
    },
    "Jhapa": {
        "temp_c": 34,
        "status": "red",
        "verdict_en": "MONSOON ALERT — Harvest Promptly & Route to Cooperative Dryer",
        "verdict_ne": "वर्षा चेतावनी — छिटो काटेर सहकारी ड्रायरमा सुकाउनुहोस्",
        "days": [
            {"day": "Day 1", "temp_c": 29, "humidity": 76, "rain_pct": 40, "dry": False},
            {"day": "Day 2", "temp_c": 26, "humidity": 88, "rain_pct": 80, "dry": False},
            {"day": "Day 3", "temp_c": 25, "humidity": 91, "rain_pct": 85, "dry": False},
            {"day": "Day 4", "temp_c": 26, "humidity": 84, "rain_pct": 70, "dry": False},
            {"day": "Day 5", "temp_c": 27, "humidity": 78, "rain_pct": 50, "dry": False},
        ],
    },
    "Kavre": {
        "temp_c": 24,
        "status": "amber",
        "verdict_en": "WAIT 2 DAYS — Early Moisture Detected; Clear Window Opens Day 3–5",
        "verdict_ne": "२ दिन पर्खनुहोस् — तेस्रो दिनदेखि लगातार ३ दिन घाम लाग्नेछ",
        "days": [
            {"day": "Day 1", "temp_c": 24, "humidity": 82, "rain_pct": 55, "dry": False},
            {"day": "Day 2", "temp_c": 25, "humidity": 78, "rain_pct": 40, "dry": False},
            {"day": "Day 3", "temp_c": 28, "humidity": 52, "rain_pct": 10, "dry": True},
            {"day": "Day 4", "temp_c": 29, "humidity": 48, "rain_pct": 5, "dry": True},
            {"day": "Day 5", "temp_c": 28, "humidity": 50, "rain_pct": 10, "dry": True},
        ],
    },
    "Morang": {
        "temp_c": 32,
        "status": "amber",
        "verdict_en": "WAIT 1 DAY — Morning Dew Clears Tomorrow for 3-Day Dry Stretch",
        "verdict_ne": "१ दिन पर्खनुहोस् — भोलिदेखि लगातार ३ दिन सुक्खा मौसम छ",
        "days": [
            {"day": "Day 1", "temp_c": 26, "humidity": 79, "rain_pct": 40, "dry": False},
            {"day": "Day 2", "temp_c": 31, "humidity": 50, "rain_pct": 10, "dry": True},
            {"day": "Day 3", "temp_c": 32, "humidity": 48, "rain_pct": 10, "dry": True},
            {"day": "Day 4", "temp_c": 31, "humidity": 54, "rain_pct": 15, "dry": True},
            {"day": "Day 5", "temp_c": 29, "humidity": 65, "rain_pct": 30, "dry": False},
        ],
    },
    "Kaski": {
        "temp_c": 25,
        "status": "green",
        "verdict_en": "CLEAR 3-DRY-DAY WINDOW — Ideal Sun-Drying Conditions in Pokhara Valley",
        "verdict_ne": "३ सुक्खा दिनको सुरक्षित समय — बाली सुकाउन उत्तम मौसम",
        "days": [
            {"day": "Day 1", "temp_c": 26, "humidity": 52, "rain_pct": 10, "dry": True},
            {"day": "Day 2", "temp_c": 27, "humidity": 49, "rain_pct": 10, "dry": True},
            {"day": "Day 3", "temp_c": 26, "humidity": 53, "rain_pct": 15, "dry": True},
            {"day": "Day 4", "temp_c": 24, "humidity": 68, "rain_pct": 35, "dry": False},
            {"day": "Day 5", "temp_c": 23, "humidity": 74, "rain_pct": 45, "dry": False},
        ],
    },
    "Kathmandu": {
        "temp_c": 23,
        "status": "green",
        "verdict_en": "CLEAR 3-DRY-DAY WINDOW — Low Spoilage Transit Window",
        "verdict_ne": "३ सुक्खा दिनको सुरक्षित समय — ढुवानी तथा भण्डारण सुरक्षित",
        "days": [
            {"day": "Day 1", "temp_c": 23, "humidity": 54, "rain_pct": 10, "dry": True},
            {"day": "Day 2", "temp_c": 24, "humidity": 50, "rain_pct": 5, "dry": True},
            {"day": "Day 3", "temp_c": 24, "humidity": 52, "rain_pct": 10, "dry": True},
            {"day": "Day 4", "temp_c": 22, "humidity": 64, "rain_pct": 25, "dry": False},
            {"day": "Day 5", "temp_c": 21, "humidity": 70, "rain_pct": 35, "dry": False},
        ],
    },
}

DEFAULT_MILL_SLOTS = [
    {"slot_code": "MS-01", "hub": "Chitwan", "facility": "Bharatpur Cooperative Mill", "day": "Next Open Slot", "window": "09:00 AM - 12:00 PM", "capacity_mt": 18.0, "booked_mt": 0.0},
    {"slot_code": "MS-02", "hub": "Kaski", "facility": "Pokhara Agro Co-op Mill", "day": "Next Open Slot", "window": "09:00 AM - 12:00 PM", "capacity_mt": 18.0, "booked_mt": 0.0},
    {"slot_code": "MS-03", "hub": "Jhapa", "facility": "Kankai Grain Mill & Dryer", "day": "Next Open Slot", "window": "01:00 PM - 05:00 PM", "capacity_mt": 22.0, "booked_mt": 0.0},
    {"slot_code": "MS-04", "hub": "Kavre", "facility": "Panchkhal Agro Cold & Mill", "day": "Next Open Slot", "window": "10:00 AM - 02:00 PM", "capacity_mt": 15.0, "booked_mt": 0.0},
    {"slot_code": "MS-05", "hub": "Morang", "facility": "Biratnagar Regional Processing", "day": "Next Open Slot", "window": "08:00 AM - 12:00 PM", "capacity_mt": 24.0, "booked_mt": 0.0},
    {"slot_code": "MS-06", "hub": "Rupandehi", "facility": "Bhairahawa Lumbini Grain Mill", "day": "Next Open Slot", "window": "09:00 AM - 01:00 PM", "capacity_mt": 20.0, "booked_mt": 0.0},
    {"slot_code": "MS-07", "hub": "Kathmandu", "facility": "Kalimati Grading & Cold Hub", "day": "Next Open Slot", "window": "10:00 AM - 03:00 PM", "capacity_mt": 16.0, "booked_mt": 0.0},
]


def _evaluate_three_dry_days(days: List[dict]) -> tuple:
    """Apply the deterministic 3-Dry-Day rule across a 5-day weather forecast."""
    dry_flags = [bool(d.get("dry")) for d in days]
    first_3dry_idx = None
    for i in range(0, max(0, len(dry_flags) - 2)):
        if dry_flags[i] and dry_flags[i + 1] and dry_flags[i + 2]:
            first_3dry_idx = i
            break

    if first_3dry_idx == 0:
        return (
            "green",
            "CLEAR 3-DRY-DAY WINDOW — Safe for Field Harvest & Natural Sun-Drying",
            "३ सुक्खा दिनको सुरक्षित समय — आजै बाली काटेर सुकाउन उपयुक्त",
        )
    if first_3dry_idx is not None:
        return (
            "amber",
            f"WAIT {first_3dry_idx} DAY(S) — Rain risk clears ahead of a 3-day dry window",
            f"{first_3dry_idx} दिन पर्खनुहोस् — त्यसपछि लगातार ३ सुक्खा दिन आउँदैछ",
        )
    return (
        "red",
        "RAIN / HUMIDITY ALERT — Fewer than 3 consecutive dry days; route to mechanical dryer",
        "वर्षा चेतावनी — लगातार ३ सुक्खा दिन छैन; सहकारी ड्रायरमा सुकाउनुहोस्",
    )


def fetch_open_meteo_weather(district: str) -> dict:
    """Fetch live 5-day forecast from Open-Meteo for a Nepali district with 30-min cache and fallback."""
    clean_district = district if district in DISTRICT_COORDS else "Chitwan"
    now = time.time()
    cached = _WEATHER_CACHE.get(clean_district)
    if cached and (now - cached.get("_fetched_at", 0) < _WEATHER_CACHE_TTL):
        return cached["data"]

    lat, lon = DISTRICT_COORDS[clean_district]
    url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
        "&daily=temperature_2m_max,precipitation_probability_max,precipitation_sum"
        "&current=temperature_2m,relative_humidity_2m"
        "&timezone=Asia%2FKathmandu&forecast_days=5"
    )
    try:
        resp = httpx.get(url, timeout=6.0)
        if resp.status_code == 200:
            raw = resp.json()
            daily = raw.get("daily") or {}
            dates = daily.get("time") or []
            temps = daily.get("temperature_2m_max") or []
            rain_probs = daily.get("precipitation_probability_max") or []
            precips = daily.get("precipitation_sum") or []

            days = []
            for idx, d_str in enumerate(dates[:5]):
                t_max = round(float(temps[idx]), 1) if idx < len(temps) and temps[idx] is not None else 26.0
                r_pct = int(round(float(rain_probs[idx]))) if idx < len(rain_probs) and rain_probs[idx] is not None else 0
                p_mm = round(float(precips[idx]), 1) if idx < len(precips) and precips[idx] is not None else 0.0
                is_dry = (r_pct <= 25) and (p_mm <= 1.0)
                try:
                    dt_label = datetime.strptime(d_str, "%Y-%m-%d").strftime("%a %b %d")
                except ValueError:
                    dt_label = d_str
                days.append({
                    "day": f"Day {idx + 1} · {dt_label}",
                    "date": d_str,
                    "temp_c": t_max,
                    "rain_pct": r_pct,
                    "precip_mm": p_mm,
                    "dry": is_dry,
                })

            if days:
                current = raw.get("current") or {}
                cur_temp = (
                    round(float(current["temperature_2m"]), 1)
                    if current.get("temperature_2m") is not None
                    else days[0]["temp_c"]
                )
                cur_hum = (
                    int(round(float(current["relative_humidity_2m"])))
                    if current.get("relative_humidity_2m") is not None
                    else 55
                )
                status, v_en, v_ne = _evaluate_three_dry_days(days)
                result = {
                    "district": clean_district,
                    "temp_c": cur_temp,
                    "humidity_pct": cur_hum,
                    "status": status,
                    "verdict_en": v_en,
                    "verdict_ne": v_ne,
                    "days": days,
                    "weather_source": "Open-Meteo Live Forecast",
                }
                _WEATHER_CACHE[clean_district] = {"_fetched_at": now, "data": result}
                return result
    except Exception:
        pass

    fallback = dict(DISTRICT_WEATHER.get(clean_district, DISTRICT_WEATHER["Chitwan"]))
    fallback["district"] = clean_district
    fallback["humidity_pct"] = fallback["days"][0].get("humidity", 55) if fallback.get("days") else 55
    fallback["weather_source"] = "Regional Weather Reference (Offline)"
    return fallback

CROP_SPOILAGE_RATES = {
    "Paddy (Rice)": 0.32,
    "Wheat": 0.24,
    "Tomato": 1.65,
    "Lentils (Pulses)": 0.28,
    "Potato": 0.42,
    "Maize": 0.35,
}

TICKER_DELTAS = {
    ("Tomato", "Kalimati"): "+6.4%",
    ("Paddy (Rice)", "Chitwan"): "+2.1%",
    ("Lentils (Pulses)", "Biratnagar"): "+3.8%",
    ("Potato", "Pokhara"): "-1.4%",
    ("Wheat", "Jhapa"): "+1.9%",
    ("Maize", "Chitwan"): "+2.7%",
    ("Tomato", "Pokhara"): "+4.2%",
    ("Paddy (Rice)", "Jhapa"): "-0.8%",
}


# [GROUP 2B: DATABASE SESSION & INITIAL SEEDER]
# Contribution: Opens per-request SQLAlchemy sessions and populates realistic Nepali cooperative & market seed data on first run.

_SEED_DONE = False


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(user: User) -> str:
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_db():
    db = SessionLocal()
    try:
        ensure_seeded(db)
        yield db
    finally:
        db.close()


def ensure_seeded(db: Session):
    global _SEED_DONE
    if _SEED_DONE:
        return
    Base.metadata.create_all(bind=engine)
    if db.query(User).count() == 0:
        seed_database(db)
    if db.query(MillSlot).count() == 0:
        db.add_all([MillSlot(**slot_data) for slot_data in DEFAULT_MILL_SLOTS])
        db.commit()
    _SEED_DONE = True


def seed_database(db: Session):
    demo_pw = hash_password("AgriPulse2026!")

    farmer1 = User(
        full_name="Ram Bahadur Adhikari",
        organization_name="Chitwan Pragatishil Krishi Sahakari",
        email="farmer@agripulse.gov.np",
        password_hash=demo_pw,
        role="farmer",
        district="Chitwan",
        citizenship_or_pan_verified=True,
        phone="+977-9845112233",
    )
    farmer2 = User(
        full_name="Kiran Rajbanshi",
        organization_name="Jhapa Kankai Grain Producers",
        email="kiran.jhapa@agripulse.gov.np",
        password_hash=demo_pw,
        role="farmer",
        district="Jhapa",
        citizenship_or_pan_verified=True,
        phone="+977-9814009988",
    )
    farmer3 = User(
        full_name="Maya Tamang",
        organization_name="Panchkhal Organic Vegetable Co-op",
        email="maya.kavre@agripulse.gov.np",
        password_hash=demo_pw,
        role="farmer",
        district="Kavre",
        citizenship_or_pan_verified=True,
        phone="+977-9841776655",
    )
    buyer1 = User(
        full_name="Sita Shrestha",
        organization_name="Kalimati Agro Exports Pvt. Ltd.",
        email="buyer@agripulse.gov.np",
        password_hash=demo_pw,
        role="buyer",
        district="Kathmandu",
        citizenship_or_pan_verified=True,
        phone="+977-9851099887",
    )
    buyer2 = User(
        full_name="Binod Agrawal",
        organization_name="Biratnagar Modern Rice & Pulse Mills",
        email="binod.mills@agripulse.gov.np",
        password_hash=demo_pw,
        role="buyer",
        district="Morang",
        citizenship_or_pan_verified=True,
        phone="+977-9802711223",
    )
    db.add_all([farmer1, farmer2, farmer3, buyer1, buyer2])
    db.flush()

    listings = [
        CropListing(
            farmer_id=farmer1.id,
            crop_name="Paddy (Rice)",
            variety="Mansuli Grade-A",
            quantity_kg=4500,
            asking_price_npr=44.5,
            harvest_date="2026-12-12",
            quality_grade="Grade A",
            district="Chitwan",
            status="active",
        ),
        CropListing(
            farmer_id=farmer1.id,
            crop_name="Lentils (Pulses)",
            variety="Shital Masuro",
            quantity_kg=1800,
            asking_price_npr=136.0,
            harvest_date="2026-12-11",
            quality_grade="Export",
            district="Chitwan",
            status="active",
        ),
        CropListing(
            farmer_id=farmer3.id,
            crop_name="Tomato",
            variety="Srijana Hybrid",
            quantity_kg=2200,
            asking_price_npr=68.0,
            harvest_date="2026-12-13",
            quality_grade="Grade A",
            district="Kavre",
            status="active",
        ),
        CropListing(
            farmer_id=farmer2.id,
            crop_name="Paddy (Rice)",
            variety="Ranjit Coarse",
            quantity_kg=8000,
            asking_price_npr=39.5,
            harvest_date="2026-12-10",
            quality_grade="Standard",
            district="Jhapa",
            status="active",
        ),
        CropListing(
            farmer_id=farmer3.id,
            crop_name="Potato",
            variety="Cardinal Red",
            quantity_kg=5000,
            asking_price_npr=47.0,
            harvest_date="2026-12-12",
            quality_grade="Grade A",
            district="Kavre",
            status="active",
        ),
        CropListing(
            farmer_id=farmer2.id,
            crop_name="Wheat",
            variety="Gautam Milling",
            quantity_kg=6200,
            asking_price_npr=41.0,
            harvest_date="2026-12-09",
            quality_grade="Grade A",
            district="Jhapa",
            status="active",
        ),
        CropListing(
            farmer_id=farmer1.id,
            crop_name="Maize",
            variety="Arun-2 Yellow",
            quantity_kg=3400,
            asking_price_npr=37.0,
            harvest_date="2026-12-10",
            quality_grade="Standard",
            district="Chitwan",
            status="active",
        ),
    ]
    db.add_all(listings)
    db.flush()

    offers = [
        TradeOffer(
            listing_id=listings[0].id,
            buyer_id=buyer1.id,
            offered_price_npr=43.5,
            quantity_kg=4500,
            transport_included=True,
            status="pending",
        ),
        TradeOffer(
            listing_id=listings[1].id,
            buyer_id=buyer2.id,
            offered_price_npr=134.0,
            quantity_kg=1800,
            transport_included=False,
            status="pending",
        ),
        TradeOffer(
            listing_id=listings[2].id,
            buyer_id=buyer1.id,
            offered_price_npr=66.5,
            quantity_kg=1500,
            transport_included=True,
            status="pending",
        ),
    ]
    db.add_all(offers)

    prices = [
        MarketPrice(crop_name="Tomato", hub_name="Kalimati", min_price_npr=64, max_price_npr=78, modal_price_npr=72, demand_index="High"),
        MarketPrice(crop_name="Tomato", hub_name="Pokhara", min_price_npr=58, max_price_npr=72, modal_price_npr=65, demand_index="High"),
        MarketPrice(crop_name="Tomato", hub_name="Chitwan", min_price_npr=46, max_price_npr=58, modal_price_npr=52, demand_index="Moderate"),
        MarketPrice(crop_name="Paddy (Rice)", hub_name="Chitwan", min_price_npr=40, max_price_npr=46, modal_price_npr=43, demand_index="High"),
        MarketPrice(crop_name="Paddy (Rice)", hub_name="Jhapa", min_price_npr=37, max_price_npr=43, modal_price_npr=40, demand_index="Surplus"),
        MarketPrice(crop_name="Paddy (Rice)", hub_name="Biratnagar", min_price_npr=41, max_price_npr=47, modal_price_npr=44, demand_index="High"),
        MarketPrice(crop_name="Lentils (Pulses)", hub_name="Biratnagar", min_price_npr=126, max_price_npr=142, modal_price_npr=135, demand_index="High"),
        MarketPrice(crop_name="Lentils (Pulses)", hub_name="Kalimati", min_price_npr=130, max_price_npr=146, modal_price_npr=138, demand_index="High"),
        MarketPrice(crop_name="Potato", hub_name="Pokhara", min_price_npr=42, max_price_npr=52, modal_price_npr=47, demand_index="Moderate"),
        MarketPrice(crop_name="Potato", hub_name="Kalimati", min_price_npr=45, max_price_npr=56, modal_price_npr=51, demand_index="High"),
        MarketPrice(crop_name="Wheat", hub_name="Jhapa", min_price_npr=38, max_price_npr=44, modal_price_npr=41, demand_index="Moderate"),
        MarketPrice(crop_name="Maize", hub_name="Chitwan", min_price_npr=34, max_price_npr=40, modal_price_npr=37, demand_index="High"),
    ]
    db.add_all(prices)

    diagnoses = [
        AIDiagnosis(
            farmer_id=farmer1.id,
            crop_name="Paddy (Rice)",
            detected_condition="Rice Blast (Magnaporthe oryzae)",
            confidence_score=91.4,
            severity="Moderate",
            treatment_plan="Apply Tricyclazole 75% WP (0.6 g/L water) or Pseudomonas fluorescens bio-fungicide; drain standing excess water and avoid excess urea top-dressing.",
        ),
        AIDiagnosis(
            farmer_id=farmer1.id,
            crop_name="Tomato",
            detected_condition="Healthy Leaf Tissue (No Pathogen Detected)",
            confidence_score=94.2,
            severity="Healthy",
            treatment_plan="Continue morning drip irrigation and maintain 3-day dry harvest inspection before crate dispatch.",
        ),
    ]
    db.add_all(diagnoses)
    db.commit()


# [GROUP 3: FASTAPI APP, SECURITY & JWT AUTHENTICATION]
# Contribution: Handles password hashing, JWT tokens, user registration, login, and 1-click demo portal access.

app = FastAPI(
    title="AgriPulse National Exchange API",
    description="Official commercial Agri-Trade, Crop Valuation & AI Diagnostic API.",
    version="2.0.0",
    redirect_slashes=False,
)


class VercelPathFixMiddleware:
    """Restores original /api/... request paths when serverless rewrites forward to /api/index.py."""

    _ENTRYPOINT_PATHS = {"/api/index.py", "/api/index", "/index.py", "/index"}
    _ENTRYPOINT_PREFIXES = ("/api/index.py/", "/index.py/", "/api/index/", "/index/")

    def __init__(self, asgi_app):
        self.asgi_app = asgi_app

    async def __call__(self, scope, receive, send):
        if scope.get("type") == "http":
            path = scope.get("path") or "/"
            raw_qs = scope.get("query_string") or b""
            pairs = parse_qsl(raw_qs.decode("latin-1"), keep_blank_values=True)

            vercel_path = None
            filtered_pairs = []
            for k, v in pairs:
                if k == "__path" and vercel_path is None:
                    vercel_path = v
                else:
                    filtered_pairs.append((k, v))

            if vercel_path is not None:
                scope["query_string"] = urlencode(filtered_pairs).encode("latin-1")

            for prefix in self._ENTRYPOINT_PREFIXES:
                if path.startswith(prefix):
                    rest = path[len(prefix):].lstrip("/")
                    path = f"/api/{rest}" if rest else "/api/health"
                    break

            if path.rstrip("/") in self._ENTRYPOINT_PATHS or path in self._ENTRYPOINT_PATHS:
                resolved = vercel_path
                if not resolved:
                    headers = {
                        k.decode("latin-1").lower(): v.decode("latin-1")
                        for k, v in (scope.get("headers") or [])
                    }
                    for hdr in (
                        "x-vercel-original-url",
                        "x-original-url",
                        "x-forwarded-uri",
                        "x-rewrite-url",
                        "x-matched-path",
                    ):
                        candidate = headers.get(hdr, "").split("?", 1)[0].strip()
                        if (
                            candidate
                            and "[" not in candidate
                            and candidate.rstrip("/") not in self._ENTRYPOINT_PATHS
                        ):
                            resolved = candidate
                            break

                if resolved:
                    if not resolved.startswith("/"):
                        resolved = "/" + resolved
                    if not resolved.startswith("/api/") and resolved != "/api":
                        resolved = "/api" + resolved
                    path = resolved

            if len(path) > 1 and path.endswith("/"):
                path = path.rstrip("/")

            scope["path"] = path
            scope["raw_path"] = path.encode("utf-8")

        await self.asgi_app(scope, receive, send)


api_router = APIRouter()

app.add_middleware(VercelPathFixMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "full_name": user.full_name,
        "organization_name": user.organization_name,
        "email": user.email,
        "role": user.role,
        "district": user.district,
        "citizenship_or_pan_verified": user.citizenship_or_pan_verified,
        "phone": user.phone,
    }


def get_optional_user(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> Optional[User]:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload.get("sub"))
    except (JWTError, ValueError, TypeError):
        return None
    return db.query(User).filter(User.id == user_id).first()


def get_required_user(user: Optional[User] = Depends(get_optional_user)) -> User:
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required. Please sign in.")
    return user


# [GROUP 4: API PAYLOAD VALIDATION SCHEMAS]
# Contribution: Validates incoming JSON payloads for auth, crop listings, trade bids, mill bookings, and AI scans.

class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2)
    organization_name: Optional[str] = None
    email: str = Field(..., min_length=4)
    password: str = Field(..., min_length=4)
    role: str = Field(..., pattern="^(farmer|buyer)$")
    district: str = Field(..., min_length=2)
    phone: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class CreateListingRequest(BaseModel):
    crop_name: str
    variety: str
    quantity_kg: float = Field(..., gt=0)
    asking_price_npr: float = Field(..., gt=0)
    harvest_date: str
    quality_grade: str
    district: str
    image_data: Optional[str] = None


class CreateOfferRequest(BaseModel):
    listing_id: int
    offered_price_npr: float = Field(..., gt=0)
    quantity_kg: float = Field(..., gt=0)
    transport_included: bool = False


class UpdateOfferRequest(BaseModel):
    action: str = Field(..., pattern="^(accept|reject|counter)$")
    counter_price_npr: Optional[float] = Field(default=None, gt=0)


class MillBookRequest(BaseModel):
    slot_id: str
    quantity_mt: float = Field(default=2.0, gt=0)
    farmer_name: Optional[str] = None


class AIDiagnoseRequest(BaseModel):
    crop_name: str
    quantity_kg: float = Field(default=1000, gt=0)
    yellowing_ratio: float = Field(..., ge=0.0, le=1.0)
    necrotic_density: float = Field(..., ge=0.0, le=1.0)
    rust_spot_ratio: float = Field(default=0.0, ge=0.0, le=1.0)
    blight_texture: float = Field(..., ge=0.0, le=1.0)
    green_vitality: float = Field(..., ge=0.0, le=1.0)
    mobilenet_top_classes: List[str] = Field(default_factory=list)


# [GROUP 5: AUTHENTICATION ENDPOINTS]
# Contribution: Exposes health check, user registration, credential sign-in, and JWT validation endpoints.

@api_router.get("/health")
def health_check():
    return {"ok": True, "service": "agripulse"}


@api_router.post("/auth/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email_clean = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == email_clean).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email is already registered.")

    org_clean = (payload.organization_name or "").strip() or f"{payload.full_name.strip()} ({payload.role.title()})"
    phone_clean = (payload.phone or "").strip() or "+977-9800000000"

    user = User(
        full_name=payload.full_name.strip(),
        organization_name=org_clean,
        email=email_clean,
        password_hash=hash_password(payload.password),
        role=payload.role,
        district=payload.district.strip(),
        citizenship_or_pan_verified=True,
        phone=phone_clean,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user)
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "full_name": user.full_name,
        "user": serialize_user(user),
    }


@api_router.post("/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email_clean = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email_clean).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user)
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "full_name": user.full_name,
        "user": serialize_user(user),
    }


@api_router.get("/auth/me")
def get_me(user: User = Depends(get_required_user)):
    return {"user": serialize_user(user)}


# [GROUP 6: B2B MARKETPLACE & TRADE CONTRACT ENGINE]
# Contribution: Powers verified harvest lot publishing, filtering, buyer purchase bids, and farmer offer settlements.

def _serialize_listing(item: CropListing) -> dict:
    weather = DISTRICT_WEATHER.get(item.district, DISTRICT_WEATHER["Chitwan"])
    dry_cert = (
        "3-Dry-Day Certified"
        if weather["status"] == "green"
        else ("Dryer Assisted" if weather["status"] == "red" else "Scheduled Dry Window")
    )
    pending_offers = sum(1 for o in item.offers if o.status == "pending")
    return {
        "id": item.id,
        "farmer_id": item.farmer_id,
        "farmer_name": item.farmer.full_name,
        "organization_name": item.farmer.organization_name,
        "verified": item.farmer.citizenship_or_pan_verified,
        "crop_name": item.crop_name,
        "variety": item.variety,
        "quantity_kg": item.quantity_kg,
        "asking_price_npr": item.asking_price_npr,
        "harvest_date": item.harvest_date,
        "quality_grade": item.quality_grade,
        "district": item.district,
        "status": item.status,
        "dry_certification": dry_cert,
        "dry_status": weather["status"],
        "pending_offers": pending_offers,
        "total_offers": len(item.offers),
        "image_data": item.image_data,
    }


@api_router.get("/listings")
def get_listings(
    crop: Optional[str] = Query(default=None),
    district: Optional[str] = Query(default=None),
    grade: Optional[str] = Query(default=None),
    min_qty: Optional[float] = Query(default=None),
    status: str = Query(default="active"),
    mine: bool = Query(default=False),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    query = db.query(CropListing)

    if crop and crop != "ALL":
        query = query.filter(CropListing.crop_name == crop)
    if district and district != "ALL":
        query = query.filter(CropListing.district == district)
    if grade and grade != "ALL":
        query = query.filter(CropListing.quality_grade == grade)
    if min_qty is not None and min_qty > 0:
        query = query.filter(CropListing.quantity_kg >= min_qty)
    if mine:
        if not user:
            raise HTTPException(status_code=401, detail="Sign in to view your listings.")
        query = query.filter(CropListing.farmer_id == user.id)
        if status and status != "all":
            query = query.filter(CropListing.status == status)
    else:
        # Public marketplace only shows active lots so cancelled/sold lots disappear immediately
        query = query.filter(CropListing.status == "active")

    rows = query.order_by(CropListing.created_at.desc()).all()
    return {"listings": [_serialize_listing(item) for item in rows]}


@api_router.get("/my-listings")
def get_my_listings(
    user: User = Depends(get_required_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(CropListing)
        .filter(CropListing.farmer_id == user.id)
        .order_by(CropListing.created_at.desc())
        .all()
    )
    return {"listings": [_serialize_listing(item) for item in rows]}


@api_router.post("/listings/{listing_id}/cancel")
def cancel_listing(
    listing_id: int,
    user: User = Depends(get_required_user),
    db: Session = Depends(get_db),
):
    listing = db.query(CropListing).filter(CropListing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    if listing.farmer_id != user.id:
        raise HTTPException(status_code=403, detail="You are not authorized to cancel this harvest lot.")
    if listing.status == "sold":
        raise HTTPException(status_code=400, detail="Cannot cancel a lot that has already been sold.")

    listing.status = "cancelled"
    for offer in listing.offers:
        if offer.status == "pending":
            offer.status = "cancelled"

    db.commit()
    return {
        "message": "Lot cancelled successfully",
        "listing_id": listing_id,
        "status": "cancelled",
    }


@api_router.post("/listings")
def create_listing(
    payload: CreateListingRequest,
    user: User = Depends(get_required_user),
    db: Session = Depends(get_db),
):
    if user.role != "farmer":
        raise HTTPException(status_code=403, detail="Only verified farmers/cooperatives can post crop lots.")

    listing = CropListing(
        farmer_id=user.id,
        crop_name=payload.crop_name.strip(),
        variety=payload.variety.strip(),
        quantity_kg=payload.quantity_kg,
        asking_price_npr=payload.asking_price_npr,
        harvest_date=payload.harvest_date.strip(),
        quality_grade=payload.quality_grade.strip(),
        district=payload.district.strip(),
        image_data=(payload.image_data or "").strip() or None,
        status="active",
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return {
        "id": listing.id,
        "message": "Harvest lot published to National Exchange.",
        "status": listing.status,
        "image_data": listing.image_data,
    }


@api_router.get("/offers")
def get_offers(
    user: User = Depends(get_required_user),
    db: Session = Depends(get_db),
):
    incoming_rows = (
        db.query(TradeOffer)
        .join(CropListing, TradeOffer.listing_id == CropListing.id)
        .filter(CropListing.farmer_id == user.id)
        .order_by(TradeOffer.created_at.desc())
        .all()
    )
    outgoing_rows = (
        db.query(TradeOffer)
        .filter(TradeOffer.buyer_id == user.id)
        .order_by(TradeOffer.created_at.desc())
        .all()
    )

    def _serialize_offer(o: TradeOffer) -> dict:
        return {
            "id": o.id,
            "listing_id": o.listing_id,
            "crop_name": o.listing.crop_name,
            "variety": o.listing.variety,
            "district": o.listing.district,
            "asking_price_npr": o.listing.asking_price_npr,
            "listing_status": o.listing.status,
            "farmer_name": o.listing.farmer.full_name,
            "farmer_org": o.listing.farmer.organization_name,
            "buyer_id": o.buyer_id,
            "buyer_name": o.buyer.full_name,
            "buyer_org": o.buyer.organization_name,
            "buyer_verified": o.buyer.citizenship_or_pan_verified,
            "offered_price_npr": o.offered_price_npr,
            "quantity_kg": o.quantity_kg,
            "total_value_npr": round(o.offered_price_npr * o.quantity_kg),
            "transport_included": o.transport_included,
            "status": o.status,
            "created_at": o.created_at.isoformat() if o.created_at else "",
        }

    return {
        "incoming": [_serialize_offer(o) for o in incoming_rows],
        "outgoing": [_serialize_offer(o) for o in outgoing_rows],
    }


@api_router.post("/offers")
def create_offer(
    payload: CreateOfferRequest,
    user: User = Depends(get_required_user),
    db: Session = Depends(get_db),
):
    if user.role != "buyer":
        raise HTTPException(status_code=403, detail="Sign in as a Commercial Buyer/Wholesaler to place bids.")

    listing = db.query(CropListing).filter(CropListing.id == payload.listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    if listing.status != "active":
        raise HTTPException(status_code=400, detail="This harvest lot is already sold.")
    if payload.quantity_kg > listing.quantity_kg:
        raise HTTPException(
            status_code=400,
            detail=f"Requested quantity exceeds available lot ({listing.quantity_kg} kg).",
        )

    offer = TradeOffer(
        listing_id=listing.id,
        buyer_id=user.id,
        offered_price_npr=payload.offered_price_npr,
        quantity_kg=payload.quantity_kg,
        transport_included=payload.transport_included,
        status="pending",
    )
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return {
        "id": offer.id,
        "status": offer.status,
        "message": f"Contract bid submitted for {listing.crop_name} ({offer.quantity_kg} kg @ NPR {offer.offered_price_npr}/kg).",
    }


@api_router.patch("/offers/{offer_id}")
def respond_to_offer(
    offer_id: int,
    payload: UpdateOfferRequest,
    user: User = Depends(get_required_user),
    db: Session = Depends(get_db),
):
    offer = db.query(TradeOffer).filter(TradeOffer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found.")
    if offer.listing.farmer_id != user.id:
        raise HTTPException(status_code=403, detail="Only the listing owner can respond to this offer.")

    if payload.action == "accept":
        offer.status = "accepted"
        offer.listing.status = "sold"
        # Close competing pending offers on the same lot
        for other in offer.listing.offers:
            if other.id != offer.id and other.status == "pending":
                other.status = "rejected"
        db.commit()
        return {"id": offer.id, "status": offer.status, "message": "Trade contract accepted. Lot marked as SOLD."}

    if payload.action == "reject":
        offer.status = "rejected"
        db.commit()
        return {"id": offer.id, "status": offer.status, "message": "Bid declined."}

    # Counter-offer updates price and keeps offer open for buyer review
    if not payload.counter_price_npr:
        raise HTTPException(status_code=400, detail="Counter price (NPR/kg) is required.")
    offer.offered_price_npr = payload.counter_price_npr
    offer.listing.asking_price_npr = payload.counter_price_npr
    db.commit()
    return {
        "id": offer.id,
        "status": offer.status,
        "counter_price_npr": offer.offered_price_npr,
        "message": f"Counter-offer issued at NPR {offer.offered_price_npr}/kg.",
    }


# [GROUP 7: DYNAMIC CROP VALUATION & KALIMATI-RATE PORT (WHOLESALE / RETAIL)]
# Contribution: Ports adityathebe/kalimati-rate retail() and wholesale() logic to Python (httpx + BeautifulSoup4) with 6h caching.

_CACHE_TTL_SECONDS = 6 * 3600  # 6-hour in-memory cache for Vercel performance
_KALIMATI_CACHE = {
    "wholesale": {"fetched_at": 0.0, "date": None, "source": "Database Seed", "items": []},
    "retail": {"fetched_at": 0.0, "date": None, "source": "Database Seed", "items": []},
}

_NEPALI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")


def _parse_npr_cell(raw: str) -> float:
    cleaned = raw.translate(_NEPALI_DIGITS)
    cleaned = cleaned.replace("Rs", "").replace("रू", "").replace(",", "").strip()
    return float(cleaned)


def _scrape_kalimati_table(url: str, set_en_session: bool = True) -> List[dict]:
    """Port of adityathebe/kalimati-rate cheerio tr/td scraper using httpx + BeautifulSoup4."""
    with httpx.Client(timeout=8.0, follow_redirects=True) as client:
        if set_en_session:
            try:
                client.get("https://kalimatimarket.gov.np/lang/en")
            except Exception:
                pass
        resp = client.get(url)
        if resp.status_code != 200:
            return []
        soup = BeautifulSoup(resp.text, "html.parser")
        parsed = []
        for tr in soup.select("tr"):
            cols = [td.get_text(strip=True) for td in tr.find_all("td")]
            if len(cols) >= 5:
                try:
                    parsed.append({
                        "commodity": cols[0],
                        "unit": cols[1] or "KG",
                        "min_npr": _parse_npr_cell(cols[2]),
                        "max_npr": _parse_npr_cell(cols[3]),
                        "avg_npr": _parse_npr_cell(cols[4]),
                    })
                except ValueError:
                    continue
        return parsed


def kalimati_wholesale() -> dict:
    """Fetch live Kalimati wholesale rates via /price HTML scrape (or official JSON fallback), cached 6 hours."""
    now = time.time()
    bucket = _KALIMATI_CACHE["wholesale"]
    if bucket["items"] and (now - bucket["fetched_at"] < _CACHE_TTL_SECONDS):
        return bucket

    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    # 1. Primary BeautifulSoup port against live https://kalimatimarket.gov.np/price
    try:
        items = _scrape_kalimati_table("https://kalimatimarket.gov.np/price", set_en_session=True)
        if items:
            bucket.update({
                "fetched_at": now,
                "date": today_str,
                "source": "Kalimati Market Board — Wholesale (Live HTML)",
                "items": items,
            })
            return bucket
    except Exception:
        pass

    # 2. Secondary official Kalimati JSON endpoint
    try:
        resp = httpx.get("https://kalimatimarket.gov.np/api/daily-prices/en", timeout=8.0, follow_redirects=True)
        if resp.status_code == 200:
            payload = resp.json()
            parsed = []
            for row in payload.get("prices") or []:
                name = str(row.get("commodityname", "")).strip()
                if not name:
                    continue
                parsed.append({
                    "commodity": name,
                    "unit": row.get("commodityunit", "KG"),
                    "min_npr": float(row.get("minprice", 0) or 0),
                    "max_npr": float(row.get("maxprice", 0) or 0),
                    "avg_npr": float(row.get("avgprice", 0) or 0),
                })
            if parsed:
                bucket.update({
                    "fetched_at": now,
                    "date": payload.get("date") or today_str,
                    "source": "Kalimati Market Board — Wholesale (Live API)",
                    "items": parsed,
                })
                return bucket
    except Exception:
        pass

    return bucket


def kalimati_retail() -> dict:
    """Fetch Kalimati retail rates (tries legacy /home/rpricelist, else derives live retail from wholesale), cached 6 hours."""
    now = time.time()
    bucket = _KALIMATI_CACHE["retail"]
    if bucket["items"] and (now - bucket["fetched_at"] < _CACHE_TTL_SECONDS):
        return bucket

    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    # 1. Legacy kalimati.js retail endpoint if restored upstream
    try:
        legacy_items = _scrape_kalimati_table("https://kalimatimarket.gov.np/home/rpricelist", set_en_session=True)
        if legacy_items:
            bucket.update({
                "fetched_at": now,
                "date": today_str,
                "source": "Kalimati Market Board — Retail (Live HTML)",
                "items": legacy_items,
            })
            return bucket
    except Exception:
        pass

    # 2. Live wholesale scrape + standard 20% Kathmandu Valley retail market margin
    ws = kalimati_wholesale()
    if ws["items"]:
        retail_items = [
            {
                "commodity": item["commodity"],
                "unit": item["unit"],
                "min_npr": round(item["min_npr"] * 1.20, 1),
                "max_npr": round(item["max_npr"] * 1.20, 1),
                "avg_npr": round(item["avg_npr"] * 1.20, 1),
            }
            for item in ws["items"]
        ]
        bucket.update({
            "fetched_at": now,
            "date": ws["date"] or today_str,
            "source": "Kalimati Market Board — Retail (+20% Live Margin)",
            "items": retail_items,
        })
        return bucket

    return bucket


def fetch_live_kalimati_prices(price_type: str = "wholesale") -> dict:
    return kalimati_retail() if price_type == "retail" else kalimati_wholesale()


def _match_live_crop_price(crop_name: str, live_items: List[dict]) -> Optional[float]:
    keywords = {
        "Tomato": ["tomato"],
        "Potato": ["potato red", "potato white"],
        "Cauliflower": ["cauli"],
        "Cabbage": ["cabbage"],
        "Onion": ["onion dry"],
        "Garlic": ["garlic dry"],
        "Ginger": ["ginger"],
        "Peas": ["green peas"],
    }.get(crop_name, [])
    if not keywords or not live_items:
        return None
    matches = [
        item["avg_npr"]
        for item in live_items
        if any(kw in item["commodity"].lower() for kw in keywords) and item["avg_npr"] > 0
    ]
    if not matches:
        return None
    return round(sum(matches) / len(matches), 1)


@api_router.get("/market-rates")
def get_market_rates(
    crop: str = Query(default="Tomato"),
    grade: str = Query(default="Grade A"),
    quantity_kg: float = Query(default=1500, gt=0),
    district: str = Query(default="Chitwan"),
    type: str = Query(default="wholesale", pattern="^(wholesale|retail)$"),
    db: Session = Depends(get_db),
):
    prices = db.query(MarketPrice).all()
    kalimati_feed = fetch_live_kalimati_prices(type)
    live_items = kalimati_feed.get("items") or []
    live_crop_avg = _match_live_crop_price(crop, live_items)

    ticker = []
    for p in prices[:8]:
        delta = TICKER_DELTAS.get((p.crop_name, p.hub_name), "+1.5%")
        ticker.append({
            "crop": p.crop_name,
            "hub": p.hub_name,
            "price_npr": p.modal_price_npr,
            "delta": delta,
            "up": not delta.startswith("-"),
        })

    matching = [p for p in prices if p.crop_name == crop]
    if not matching:
        matching = [prices[0]]

    grade_mult = {"Export": 1.14, "Grade A": 1.05, "Standard": 0.94}.get(grade, 1.0)
    db_avg_modal = sum(p.modal_price_npr for p in matching) / len(matching)
    if type == "retail" and live_crop_avg is None:
        db_avg_modal = round(db_avg_modal * 1.20, 1)

    base_modal = live_crop_avg if live_crop_avg is not None else db_avg_modal
    recommended_price = round(base_modal * grade_mult, 1)
    estimated_total = round(recommended_price * quantity_kg)

    trend_factors = [0.92, 0.94, 0.96, 0.95, 0.98, 1.0, 1.02]
    trend_7day = [
        {"day": f"Day -{6 - idx}" if idx < 6 else "Today", "price_npr": round(recommended_price * f, 1)}
        for idx, f in enumerate(trend_factors)
    ]

    weather = fetch_open_meteo_weather(district)
    temp_c = weather["temp_c"]
    temp_mult = 0.8 if temp_c <= 24 else (1.0 if temp_c <= 29 else (1.35 if temp_c <= 33 else 1.65))
    hourly_spoil = CROP_SPOILAGE_RATES.get(crop, 0.45)

    hub_comparison = []
    for hub_name, hub_meta in HUB_LOGISTICS.items():
        hub_price_row = next((p for p in matching if p.hub_name == hub_name), None)
        if hub_name == "Kalimati" and live_crop_avg is not None:
            hub_modal = live_crop_avg
        else:
            raw_modal = hub_price_row.modal_price_npr if hub_price_row else base_modal
            hub_modal = round(raw_modal * 1.20, 1) if (type == "retail" and live_crop_avg is None) else raw_modal
        unit_price = round(hub_modal * grade_mult, 1)

        same_district = hub_meta["district"].lower() == district.lower()
        transit_hrs = 1.5 if same_district else round(4.5 * hub_meta["distance_factor"], 1)
        effective_hrs = transit_hrs if not hub_meta["cold_chain"] else min(1.5, transit_hrs) + max(0.0, transit_hrs - 1.5) * 0.35
        spoil_pct = min(45.0, round(hourly_spoil * temp_mult * effective_hrs, 1))

        usable_kg = round(quantity_kg * (1 - spoil_pct / 100), 1)
        transport_npr = round(transit_hrs * 750 + (quantity_kg * 0.9 if not same_district else quantity_kg * 0.3))
        net_profit_npr = round(usable_kg * unit_price - transport_npr)

        hub_comparison.append({
            "hub": hub_name,
            "unit_price_npr": unit_price,
            "transit_hrs": transit_hrs,
            "spoilage_pct": spoil_pct,
            "transport_npr": transport_npr,
            "net_profit_npr": net_profit_npr,
            "cold_chain": hub_meta["cold_chain"],
        })

    hub_comparison.sort(key=lambda x: x["net_profit_npr"], reverse=True)
    best_hub = hub_comparison[0]

    priority_terms = ["tomato", "potato", "cauli", "cabbage", "onion", "garlic", "ginger", "pea", "bean", "chilli"]
    curated_live = [
        item for item in live_items
        if any(t in item["commodity"].lower() for t in priority_terms)
    ][:24]

    return {
        "price_type": type,
        "ticker": ticker,
        "kalimati_date": kalimati_feed.get("date"),
        "kalimati_source": kalimati_feed.get("source"),
        "kalimati_live": curated_live,
        "market_prices": [
            {
                "id": p.id,
                "crop_name": p.crop_name,
                "hub_name": p.hub_name,
                "min_price_npr": p.min_price_npr,
                "max_price_npr": p.max_price_npr,
                "modal_price_npr": p.modal_price_npr,
                "demand_index": p.demand_index,
            }
            for p in prices
        ],
        "valuation": {
            "crop": crop,
            "grade": grade,
            "quantity_kg": quantity_kg,
            "district": district,
            "price_type": type,
            "recommended_price_npr": recommended_price,
            "estimated_total_npr": estimated_total,
            "used_live_kalimati": live_crop_avg is not None,
            "trend_7day": trend_7day,
            "best_hub": best_hub,
            "hub_comparison": hub_comparison,
            "harvest_advisory": weather,
        },
    }


# [GROUP 8: POST-HARVEST LOGISTICS & MILL QUEUE COORDINATOR]
# Contribution: Delivers 3-dry-day district forecasts, spoilage curves, and cooperative mill slot reservations.

@api_router.get("/logistics")
def get_logistics(
    district: str = Query(default="Chitwan"),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    weather = fetch_open_meteo_weather(district)
    spoilage_curve = []
    for hr in [0, 6, 12, 18, 24, 36, 48, 60, 72]:
        t_mult = 1.0 if weather["temp_c"] <= 28 else 1.4
        spoilage_curve.append({
            "hour": f"{hr}h",
            "tomato_ambient": min(96.0, round(1.55 * t_mult * hr, 1)),
            "tomato_cold": min(96.0, round(1.55 * t_mult * (min(1.5, hr) + max(0, hr - 1.5) * 0.34), 1)),
            "paddy_wet_queue": min(65.0, round(0.45 * t_mult * hr, 1)),
        })

    db_slots = db.query(MillSlot).order_by(MillSlot.id.asc()).all()
    mill_slots = [
        {
            "id": s.slot_code,
            "db_id": s.id,
            "hub": s.hub,
            "facility": s.facility,
            "day": s.day,
            "window": s.window,
            "capacity_mt": round(s.capacity_mt, 1),
            "booked_mt": round(s.booked_mt, 1),
            "remaining_mt": round(max(0.0, s.capacity_mt - s.booked_mt), 1),
        }
        for s in db_slots
    ]

    booking_query = db.query(MillBooking).filter(MillBooking.district == district)
    if user:
        booking_query = db.query(MillBooking).filter(
            (MillBooking.user_id == user.id) | (MillBooking.district == district)
        )
    recent_bookings = (
        booking_query.order_by(MillBooking.created_at.desc()).limit(6).all()
    )

    return {
        "district": district,
        "weather": weather,
        "mill_slots": mill_slots,
        "bookings": [
            {
                "id": b.id,
                "slot_id": b.slot.slot_code if b.slot else "",
                "facility": b.slot.facility if b.slot else "",
                "farmer_name": b.farmer_name,
                "district": b.district,
                "quantity_mt": b.quantity_mt,
                "status": b.status,
                "created_at": b.created_at.isoformat() if b.created_at else "",
            }
            for b in recent_bookings
        ],
        "spoilage_curve": spoilage_curve,
    }


@api_router.post("/logistics/book")
def book_logistics_slot(
    payload: MillBookRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    slot = db.query(MillSlot).filter(MillSlot.slot_code == payload.slot_id).first()
    if not slot and payload.slot_id.isdigit():
        slot = db.query(MillSlot).filter(MillSlot.id == int(payload.slot_id)).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Mill slot not found.")

    remaining = round(max(0.0, slot.capacity_mt - slot.booked_mt), 2)
    if payload.quantity_mt > remaining:
        raise HTTPException(
            status_code=400,
            detail=f"Slot only has {remaining} MT capacity remaining.",
        )

    slot.booked_mt = round(slot.booked_mt + payload.quantity_mt, 2)
    farmer_label = (
        user.full_name
        if user
        else ((payload.farmer_name or "").strip() or "Walk-in Cooperative Producer")
    )
    booking = MillBooking(
        slot_id=slot.id,
        user_id=user.id if user else None,
        farmer_name=farmer_label,
        district=slot.hub,
        quantity_mt=round(payload.quantity_mt, 2),
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(slot)
    db.refresh(booking)

    new_remaining = round(max(0.0, slot.capacity_mt - slot.booked_mt), 1)
    return {
        "confirmed": True,
        "booking_id": booking.id,
        "slot_id": slot.slot_code,
        "facility": slot.facility,
        "booked_mt": round(slot.booked_mt, 1),
        "capacity_mt": round(slot.capacity_mt, 1),
        "remaining_mt": new_remaining,
        "message": f"Reserved {payload.quantity_mt} MT at {slot.facility} ({slot.day}, {slot.window}).",
    }


# [GROUP 9: AI / ML CROP PATHOLOGY CLASSIFIER (KINDWISE CROP.HEALTH SDK)]
# Contribution: Sends uploaded crop photos to Kindwise CropHealthApi for real disease diagnosis, severity, and treatment steps.


def _format_kindwise_treatment(treatment_obj) -> str:
    """Convert Kindwise treatment details dict into clean numbered steps."""
    steps = []
    if isinstance(treatment_obj, dict):
        for section in ("biological", "chemical", "prevention"):
            items = treatment_obj.get(section) or []
            if isinstance(items, list):
                for entry in items:
                    text = str(entry).strip()
                    if text:
                        steps.append(f"[{section.title()}] {text}")
    elif isinstance(treatment_obj, list):
        steps = [str(x).strip() for x in treatment_obj if str(x).strip()]
    elif isinstance(treatment_obj, str) and treatment_obj.strip():
        steps = [treatment_obj.strip()]

    if not steps:
        steps = [
            "Inspect affected leaves closely and remove heavily infected foliage.",
            "Consult local Krishi Gyan Kendra agronomist before applying broad-spectrum fungicide.",
        ]
    return "\n".join(f"{idx}. {step}" for idx, step in enumerate(steps[:6], start=1))


@api_router.post("/ai/diagnose")
async def diagnose_crop(
    request: Request,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    load_dotenv(override=False)
    api_key = (os.getenv("CROP_HEALTH_API_KEY") or "").strip()
    if not api_key or api_key == "PASTE_YOUR_KINDWISE_KEY_HERE":
        raise HTTPException(
            status_code=400,
            detail="Please add your CROP_HEALTH_API_KEY in .env (locally) or Vercel Environment Variables.",
        )

    crop = "Crop"
    quantity_kg = 1500.0
    image_bytes: Optional[bytes] = None

    content_type = (request.headers.get("content-type") or "").lower()
    if "multipart/form-data" in content_type:
        form = await request.form()
        crop = str(form.get("crop_name") or "Crop").strip()
        try:
            quantity_kg = float(form.get("quantity_kg") or 1500)
        except ValueError:
            quantity_kg = 1500.0
        upload = form.get("file") or form.get("image")
        if upload is not None and hasattr(upload, "read"):
            image_bytes = await upload.read()
        elif form.get("image_base64"):
            raw_b64 = str(form.get("image_base64"))
            if "," in raw_b64:
                raw_b64 = raw_b64.split(",", 1)[1]
            image_bytes = base64.b64decode(raw_b64)
    else:
        body = await request.json()
        crop = str(body.get("crop_name") or "Crop").strip()
        quantity_kg = float(body.get("quantity_kg") or 1500)
        raw_b64 = str(body.get("image_base64") or "").strip()
        if raw_b64:
            if "," in raw_b64:
                raw_b64 = raw_b64.split(",", 1)[1]
            try:
                image_bytes = base64.b64decode(raw_b64)
            except Exception as exc:
                raise HTTPException(status_code=400, detail=f"Invalid base64 image payload: {exc}")

    if not image_bytes:
        raise HTTPException(status_code=400, detail="Please upload or capture a crop photo to analyze.")

    try:
        kindwise_api = CropHealthApi(api_key=api_key)
        identification = kindwise_api.identify(
            image_bytes,
            details=["description", "treatment", "symptoms", "severity"],
            similar_images=True,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Kindwise Crop.health API error: {exc}",
        )

    result = identification.result
    if not result:
        raise HTTPException(status_code=502, detail="Kindwise API returned an empty identification result.")

    detected_crop = crop
    if result.crop and result.crop.suggestions:
        detected_crop = result.crop.suggestions[0].name

    disease_suggestions = result.disease.suggestions if (result.disease and result.disease.suggestions) else []
    if disease_suggestions:
        top = disease_suggestions[0]
        condition = top.name
        scientific_name = getattr(top, "scientific_name", None)
        confidence = round((top.probability or 0.0) * 100, 1)
        details = top.details or {}
        severity_raw = str(details.get("severity") or "").strip()
        if severity_raw:
            severity = severity_raw.title()
        elif "healthy" in condition.lower():
            severity = "Healthy"
        elif confidence >= 70:
            severity = "High"
        else:
            severity = "Moderate"

        description = str(details.get("description") or "").strip()
        symptoms = str(details.get("symptoms") or "").strip()
        treatment = _format_kindwise_treatment(details.get("treatment"))
        similar_images = [img.url for img in (top.similar_images or [])[:3] if getattr(img, "url", None)]
    else:
        condition = "Healthy Crop Foliage (No Disease Detected)"
        scientific_name = None
        confidence = round((result.is_plant.probability or 0.95) * 100, 1)
        severity = "Healthy"
        description = "No major foliar pathogen detected by Kindwise Crop.health."
        symptoms = ""
        treatment = (
            "1. Maintain regular field scouting and clean irrigation.\n"
            "2. Check 3-Dry-Day weather forecast before cutting."
        )
        similar_images = []

    loss_avoided_pct = 0.05 if severity == "Healthy" else (0.26 if severity == "High" else 0.18)
    ref_price = {"Tomato": 65, "Paddy (Rice)": 43, "Lentils (Pulses)": 135, "Wheat": 41, "Potato": 43, "Maize": 37}.get(crop, 50)
    yield_saved_kg = round(quantity_kg * loss_avoided_pct, 1)
    value_saved_npr = round(yield_saved_kg * ref_price)

    farmer_id = user.id if user else None
    if not farmer_id:
        demo_farmer = db.query(User).filter(User.email == "farmer@agripulse.gov.np").first()
        farmer_id = demo_farmer.id if demo_farmer else 1

    record = AIDiagnosis(
        farmer_id=farmer_id,
        crop_name=detected_crop,
        detected_condition=condition,
        confidence_score=confidence,
        severity=severity,
        treatment_plan=treatment,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "provider": "Kindwise Crop.health API",
        "crop_name": detected_crop,
        "detected_condition": condition,
        "scientific_name": scientific_name,
        "confidence_score": confidence,
        "severity": severity,
        "description": description,
        "symptoms": symptoms,
        "treatment_plan": treatment,
        "similar_images": similar_images,
        "yield_saved_kg": yield_saved_kg,
        "value_saved_npr": value_saved_npr,
        "created_at": record.created_at.isoformat() if record.created_at else "",
    }


@api_router.get("/ai/history")
def get_ai_history(
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    target_id = user.id if user else None
    if not target_id:
        demo_farmer = db.query(User).filter(User.email == "farmer@agripulse.gov.np").first()
        target_id = demo_farmer.id if demo_farmer else 1

    rows = (
        db.query(AIDiagnosis)
        .filter(AIDiagnosis.farmer_id == target_id)
        .order_by(AIDiagnosis.created_at.desc())
        .limit(10)
        .all()
    )
    return {
        "history": [
            {
                "id": r.id,
                "crop_name": r.crop_name,
                "detected_condition": r.detected_condition,
                "confidence_score": r.confidence_score,
                "severity": r.severity,
                "treatment_plan": r.treatment_plan,
                "created_at": r.created_at.isoformat() if r.created_at else "",
            }
            for r in rows
        ]
    }


# [GROUP 10: ROUTER MOUNTING & LOCAL STATIC ASSET HOSTING]
# Contribution: Mounts API routes under /api (plus root fallback on Vercel) and serves public/ locally.

app.include_router(api_router, prefix="/api")
app.include_router(api_router, include_in_schema=False)

_public_dir = Path(__file__).resolve().parent.parent / "public"
if not os.getenv("VERCEL") and _public_dir.exists():
    app.mount("/", StaticFiles(directory=str(_public_dir), html=True), name="public")
