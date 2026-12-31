"""Runs the Telegram bot online: Telegram sends each new message to this site.

Used on Vercel, where no process keeps running to ask for messages (see lead_bot_runner).
"""

from __future__ import annotations

import hashlib
import hmac
import time

from app.config import settings
from app.services import telegram

PATH = "/api/telegram/webhook"
# The Leads page asks every few seconds; Telegram does not need to be asked that often.
STATUS_SECONDS = 60
_cached: tuple[float, str, dict] | None = None


def secret() -> str:
    """Sent by Telegram with every message, so that nobody else can post messages here."""
    text = f"telegram-webhook:{settings.telegram_bot_token}"
    return hmac.new(settings.secret_key.encode(), text.encode(), hashlib.sha256).hexdigest()


def _url(host: str) -> str:
    return f"https://{settings.public_host or host}{PATH}"


def status(host: str) -> dict:
    global _cached
    url = _url(host)
    if _cached and _cached[1] == url and time.monotonic() - _cached[0] < STATUS_SECONDS:
        return _cached[2]
    result: dict = {"connected": False, "username": None, "error": None}
    try:
        result["username"] = telegram.call("getMe")["username"]
        info = telegram.call("getWebhookInfo")
        result["connected"] = info.get("url") == url
        # Telegram keeps the last error after it is solved; messages still waiting mean it is not.
        if result["connected"] and info.get("pending_update_count") and info.get("last_error_message"):
            result.update(connected=False, error=info["last_error_message"])
    except telegram.TelegramError as err:
        result["error"] = "Telegram did not accept the bot token" if err.code in (401, 404) else str(err)
    _cached = (time.monotonic(), url, result)
    return result


def connect(host: str) -> None:
    global _cached
    telegram.call(
        "setWebhook",
        {
            "url": _url(host),
            "secret_token": secret(),
            "allowed_updates": ["message"],
            # One at a time, so that quick answers from one person stay in order.
            "max_connections": 1,
        },
    )
    _cached = None
