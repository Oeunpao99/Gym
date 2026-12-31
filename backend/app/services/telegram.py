"""A small Telegram Bot API client. Errors never include the address, because it holds the token."""

from __future__ import annotations

import base64
import json
import urllib.error
import urllib.request

from app.config import settings


# Small profile photos are 160 x 160 pixels, around 10 KB.
MAX_PHOTO_BYTES = 200_000


class TelegramError(Exception):
    def __init__(self, code: int, description: str):
        super().__init__(description)
        self.code = code


def call(method: str, payload: dict | None = None, timeout: float = 10):
    request = urllib.request.Request(
        f"{settings.telegram_api_url}/bot{settings.telegram_bot_token}/{method}",
        data=json.dumps(payload or {}).encode(),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.load(response)["result"]
    except urllib.error.HTTPError as err:
        try:
            description = json.load(err).get("description", "Telegram error")
        except ValueError:
            description = "Telegram error"
        raise TelegramError(err.code, description) from None
    except (OSError, ValueError, KeyError):
        raise TelegramError(0, "Cannot reach Telegram") from None


def download_photo(file_id: str) -> str | None:
    """A profile photo as a data URL, or None when it cannot be read."""
    path = call("getFile", {"file_id": file_id}).get("file_path")
    if not path:
        return None
    try:
        with urllib.request.urlopen(
            f"{settings.telegram_api_url}/file/bot{settings.telegram_bot_token}/{path}", timeout=10
        ) as response:
            data = response.read(MAX_PHOTO_BYTES + 1)
    except (OSError, ValueError):
        raise TelegramError(0, "Cannot download the photo") from None
    if len(data) > MAX_PHOTO_BYTES or not data.startswith(b"\xff\xd8"):
        return None
    return "data:image/jpeg;base64," + base64.b64encode(data).decode()


def send_message(chat_id: int, text: str, keyboard: list[list] | None = None) -> None:
    """`keyboard` replaces the buttons; without it the current ones stay."""
    payload: dict = {"chat_id": chat_id, "text": text}
    if keyboard:
        payload["reply_markup"] = {"keyboard": keyboard, "resize_keyboard": True}
    call("sendMessage", payload)
