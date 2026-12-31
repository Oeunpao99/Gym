"""Whether a member may enter: they need hours left."""

from __future__ import annotations

from app.services.hours import has_hours


def member_scan_status(minutes_left: int | None) -> tuple[bool, str, str]:
    """Returns (can_scan, result, message)."""
    if has_hours(minutes_left):
        return True, "allowed", "Has hours left."
    return False, "blocked", "No hours left. Sell a package to add more."
