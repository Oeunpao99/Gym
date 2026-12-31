"""Members CSV export, ported from server.js csvEscape + /api/export/members.csv."""

from __future__ import annotations

import csv
import io

from app.models.member import Member
from app.services.hours import hours_status

_COLUMNS = [
    "member_code",
    "name",
    "email",
    "phone",
    "membership_type",
    "join_date",
    "hours_left",
    "status",
    "branch",
    "remarks",
    "trainer",
]


def build_members_csv(members: list[Member]) -> str:
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(_COLUMNS)
    for member in members:
        writer.writerow(
            [
                member.member_code,
                member.name,
                member.email or "",
                member.phone or "",
                member.membership_type,
                member.join_date or "",
                "unlimited" if member.minutes_left is None else round(member.minutes_left / 60, 2),
                hours_status(member.minutes_left),
                member.branch or "",
                member.remarks or "",
                member.trainer_name or "",
            ]
        )
    return buffer.getvalue()
