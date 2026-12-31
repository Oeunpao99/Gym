"""The conversation of the Telegram bot: a few questions that qualify a lead, then a small menu."""

from __future__ import annotations

import re

from sqlalchemy.orm import Session

from app.models.branch import Branch
from app.models.lead import Lead, LeadMessage
from app.models.membership_type import MembershipType

GYM_NAME = "P-Latte Gym"
MAX_TEXT = 1000

LANGUAGES = {"English": "en", "ខ្មែរ": "km"}

# Staff always see the English value, whichever language the lead chose.
GOALS = {
    "Lose weight": "សម្រកទម្ងន់",
    "Build muscle": "បង្កើនសាច់ដុំ",
    "Get fit": "រក្សាសុខភាព",
    "Boxing or sport": "ប្រដាល់ ឬកីឡា",
}
STARTS = {"This week": "សប្តាហ៍នេះ", "This month": "ខែនេះ", "Just looking": "គ្រាន់តែសួរព័ត៌មាន"}
MENU = {"Prices": "តម្លៃ", "Location": "ទីតាំង", "Talk to staff": "និយាយជាមួយបុគ្គលិក", "My hours": "ម៉ោងរបស់ខ្ញុំ"}

TEXT = {
    "goal": {"en": "What is your main goal?", "km": "តើគោលដៅសំខាន់របស់អ្នកគឺអ្វី?"},
    "start": {"en": "When would you like to start?", "km": "តើអ្នកចង់ចាប់ផ្តើមនៅពេលណា?"},
    "package": {"en": "Which package interests you?", "km": "តើអ្នកចាប់អារម្មណ៍កញ្ចប់មួយណា?"},
    "phone": {
        "en": "Please share your phone number so our team can contact you. Tap the button, or type the number.",
        "km": "សូមផ្ញើលេខទូរស័ព្ទរបស់អ្នក ដើម្បីឱ្យក្រុមការងារយើងទាក់ទងទៅ។ ចុចប៊ូតុង ឬវាយលេខ។",
    },
    "choose": {"en": "Please tap one of the buttons.", "km": "សូមចុចប៊ូតុងមួយ។"},
    "bad_phone": {
        "en": "That does not look like a phone number. Please try again, or tap Skip.",
        "km": "លេខនេះមិនត្រឹមត្រូវទេ។ សូមព្យាយាមម្តងទៀត ឬចុចរំលង។",
    },
    "done": {
        "en": "Thank you, {name}! Our team will contact you soon.\n\n"
        "How to become a member:\n"
        "1. Visit us{place}.\n"
        "2. Choose a package and pay at the front desk.\n"
        "3. Get your member code and start training.",
        "km": "សូមអរគុណ {name}! ក្រុមការងារយើងនឹងទាក់ទងអ្នកឆាប់ៗ។\n\n"
        "របៀបក្លាយជាសមាជិក៖\n"
        "1. មកកាន់ក្លឹបរបស់យើង{place}។\n"
        "2. ជ្រើសរើសកញ្ចប់ ហើយបង់ប្រាក់នៅតុទទួលភ្ញៀវ។\n"
        "3. ទទួលលេខកូដសមាជិក ហើយចាប់ផ្តើមហាត់។",
    },
    "staff": {
        "en": "Our team has been told and will reply here. You can type your question now.",
        "km": "យើងបានជូនដំណឹងដល់ក្រុមការងារហើយ ហើយគេនឹងឆ្លើយតបនៅទីនេះ។ អ្នកអាចសរសេរសំណួរឥឡូវនេះ។",
    },
    "received": {
        "en": "Thank you. Our team will reply here.",
        "km": "សូមអរគុណ។ ក្រុមការងារយើងនឹងឆ្លើយតបនៅទីនេះ។",
    },
    "hours": {"en": "Your balance: {hours}.", "km": "ម៉ោងនៅសល់របស់អ្នក៖ {hours}"},
    "welcome_back": {"en": "Hello {name}! How can we help?", "km": "សួស្តី {name}! តើយើងអាចជួយអ្វីបាន?"},
    "member": {
        "en": "Welcome, {name}! You are now a member.\n\nMember code: {code}\nBalance: {hours}\n\n"
        "Show your code at the front desk to check in.",
        "km": "សូមស្វាគមន៍ {name}! ឥឡូវនេះអ្នកជាសមាជិកហើយ។\n\nលេខកូដសមាជិក៖ {code}\nម៉ោងនៅសល់៖ {hours}\n\n"
        "សូមបង្ហាញលេខកូដនៅតុទទួលភ្ញៀវពេលមកហាត់។",
    },
}
NOT_SURE = {"en": "Not sure yet", "km": "មិនទាន់ច្បាស់"}
SHARE = {"en": "Share my number", "km": "ផ្ញើលេខរបស់ខ្ញុំ"}
SKIP = {"en": "Skip", "km": "រំលង"}

Reply = tuple[str, list[list] | None]


def say(lead: Lead, key: str, **values) -> str:
    return TEXT[key][lead.language].format(**values)


def hours_text(minutes: int | None, language: str) -> str:
    if minutes is None:
        return "មិនកំណត់" if language == "km" else "unlimited"
    hours, rest = divmod(max(minutes, 0), 60)
    if language == "km":
        return f"{hours} ម៉ោង" + (f" {rest} នាទី" if rest else "")
    return f"{hours}h" + (f" {rest}m" if rest else "")


def _options(choices: dict[str, str], language: str) -> list[list]:
    labels = list(choices) if language == "en" else list(choices.values())
    return [labels[i : i + 2] for i in range(0, len(labels), 2)]


def _pick(choices: dict[str, str], text: str) -> str | None:
    """The English value for a button text in either language."""
    wanted = text.casefold()
    return next((en for en, km in choices.items() if wanted in (en.casefold(), km.casefold())), None)


def _packages(db: Session) -> dict[str, str]:
    rows = db.query(MembershipType).order_by(MembershipType.price, MembershipType.id).all()
    return {f"{p.name} - ${p.price:,.2f}".replace(".00", ""): p.name for p in rows}


def menu_keyboard(lead: Lead) -> list[list]:
    choices = {en: km for en, km in MENU.items() if en != "My hours" or lead.member_id}
    return _options(choices, lead.language)


def _place(db: Session, separator: str) -> str:
    branch = db.query(Branch).order_by(Branch.id).first()
    if not branch:
        return ""
    return separator.join(filter(None, [branch.name, branch.address, branch.phone]))


def _ask(db: Session, lead: Lead) -> Reply:
    """The question for the current step."""
    language = lead.language
    if lead.bot_step == "language":
        text = (
            f"Hello {lead.name}! Welcome to {GYM_NAME}. Please choose a language.\n\n"
            f"សួស្តី {lead.name}! សូមស្វាគមន៍មកកាន់ {GYM_NAME}។ សូមជ្រើសរើសភាសា។"
        )
        return text, [list(LANGUAGES)]
    if lead.bot_step == "goal":
        return say(lead, "goal"), _options(GOALS, language)
    if lead.bot_step == "start":
        return say(lead, "start"), _options(STARTS, language)
    if lead.bot_step == "package":
        return say(lead, "package"), [[label] for label in _packages(db)] + [[NOT_SURE[language]]]
    if lead.bot_step == "phone":
        return say(lead, "phone"), [[{"text": SHARE[language], "request_contact": True}], [SKIP[language]]]
    place = _place(db, ", ")
    if place:
        place = f": {place}" if language == "en" else f"៖ {place}"
    return say(lead, "done", name=lead.name, place=place), menu_keyboard(lead)


def _menu_reply(db: Session, lead: Lead, choice: str) -> Reply:
    keyboard = menu_keyboard(lead) if lead.bot_step == "done" else None
    if choice == "Prices":
        return "\n".join(_packages(db)) or say(lead, "staff"), keyboard
    if choice == "Location":
        return _place(db, "\n") or say(lead, "staff"), keyboard
    if choice == "My hours":
        minutes = lead.member.minutes_left if lead.member else 0
        return say(lead, "hours", hours=hours_text(minutes, lead.language)), keyboard
    lead.needs_reply = True
    return say(lead, "staff"), keyboard


def _answer(db: Session, lead: Lead, text: str, contact_phone: str | None) -> list[Reply]:
    """Store the answer to the current question and return what to say next."""
    step = lead.bot_step
    if step == "language":
        if text not in LANGUAGES:
            return [_ask(db, lead)]
        lead.language = LANGUAGES[text]
        lead.bot_step = "goal"
    elif step == "goal":
        # Their own words are useful to staff too.
        lead.goal = _pick(GOALS, text) or text[:200]
        lead.bot_step = "start"
    elif step == "start":
        choice = _pick(STARTS, text)
        if not choice:
            return [(say(lead, "choose"), None), _ask(db, lead)]
        lead.start_when = choice
        lead.bot_step = "package"
    elif step == "package":
        packages = _packages(db)
        name = packages.get(text) or next((n for n in packages.values() if n.casefold() == text.casefold()), None)
        if not name and text not in NOT_SURE.values():
            return [(say(lead, "choose"), None), _ask(db, lead)]
        lead.package = name
        lead.bot_step = "phone"
    elif step == "phone":
        if text not in SKIP.values():
            phone = contact_phone or text
            if not re.fullmatch(r"\+?[\d\s().-]{8,24}", phone) or not 8 <= len(re.sub(r"\D", "", phone)) <= 15:
                return [(say(lead, "bad_phone"), None)]
            lead.phone = phone
        lead.bot_step = "done"
    return [_ask(db, lead)]


def _chat(db: Session, lead: Lead) -> list[Reply]:
    """A free message after the questions goes to staff. Say so once, not after every line."""
    lead.needs_reply = True
    last = (
        db.query(LeadMessage)
        .filter(LeadMessage.lead_id == lead.id, LeadMessage.sender != "lead")
        .order_by(LeadMessage.id.desc())
        .first()
    )
    promised = {*TEXT["received"].values(), *TEXT["staff"].values()}
    if last and (last.sender == "staff" or last.text in promised):
        return []
    return [(say(lead, "received"), menu_keyboard(lead))]


def handle_message(db: Session, message: dict) -> tuple[Lead, list[Reply]] | None:
    """Update the lead for one incoming message. Returns the replies to send; the caller commits."""
    chat = message.get("chat", {})
    sender = message.get("from", {})
    if chat.get("type") != "private" or sender.get("is_bot"):
        return None

    contact = message.get("contact")
    text = (message.get("text") or message.get("caption") or "").strip()[:MAX_TEXT]
    shown = contact.get("phone_number", "") if contact else text or "[photo, voice or file: open Telegram to see it]"
    name = " ".join(filter(None, [sender.get("first_name"), sender.get("last_name")])).strip()[:120] or "Friend"

    lead = db.query(Lead).filter(Lead.telegram_chat_id == chat["id"]).first()
    is_new = lead is None
    if is_new:
        lead = Lead(telegram_chat_id=chat["id"], name=name, language="en", bot_step="language", stage="New")
        db.add(lead)
    lead.telegram_username = sender.get("username")
    db.flush()

    if is_new:
        replies = [_ask(db, lead)]
    elif text.startswith("/start"):
        if lead.member_id:
            replies = [(say(lead, "welcome_back", name=lead.name), menu_keyboard(lead))]
        else:
            lead.bot_step = "language"
            if lead.stage == "Lost":
                lead.stage = "New"
            replies = [_ask(db, lead)]
    elif lead.bot_step != "language" and (choice := _pick(MENU, text)) and (choice != "My hours" or lead.member_id):
        replies = [_menu_reply(db, lead, choice)]
        if lead.bot_step != "done":
            replies.append(_ask(db, lead))
    elif lead.bot_step == "done":
        replies = _chat(db, lead)
    else:
        replies = _answer(db, lead, text, contact.get("phone_number") if contact else None)

    db.add(LeadMessage(lead_id=lead.id, sender="lead", text=shown))
    db.flush()
    return lead, replies
