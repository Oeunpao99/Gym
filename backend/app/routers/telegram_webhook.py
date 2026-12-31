import hmac
import logging

from fastapi import APIRouter, Header, HTTPException, status

from app.config import settings
from app.services import lead_bot_runner, lead_bot_webhook

logger = logging.getLogger("uvicorn.error")

router = APIRouter(tags=["telegram"])


@router.post(lead_bot_webhook.PATH, include_in_schema=False)
def receive(update: dict, x_telegram_bot_api_secret_token: str = Header("")):
    """One message from Telegram. There is no login here; the secret proves who sent it."""
    if not settings.telegram_bot_token or not hmac.compare_digest(
        x_telegram_bot_api_secret_token.encode(), lead_bot_webhook.secret().encode()
    ):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not allowed")
    try:
        lead_bot_runner.process(update)
    except Exception:
        # Still answered with success, or Telegram would send the same message again and again.
        logger.exception("Telegram bot: one message could not be handled")
    return {"ok": True}
