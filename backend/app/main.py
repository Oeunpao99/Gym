from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import (
    app_info,
    auth,
    branches,
    checkins,
    export,
    leads,
    members,
    membership_types,
    promotions,
    purchases,
    reports,
    scan,
    security,
    telegram_webhook,
    trainers,
    tv,
    visits,
)
from app.services import lead_bot_runner


@asynccontextmanager
async def lifespan(_app: FastAPI):
    lead_bot_runner.start()
    yield


app = FastAPI(title="P-Latte Gym API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for router_module in (
    app_info,
    auth,
    members,
    purchases,
    membership_types,
    branches,
    promotions,
    reports,
    leads,
    security,
    telegram_webhook,
    trainers,
    visits,
    checkins,
    tv,
    scan,
    export,
):
    # The branch TV has no login and needs a process that keeps running, so it stays off online.
    if router_module is tv and settings.serverless:
        continue
    app.include_router(router_module.router)
