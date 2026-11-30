"""Formatting helpers for SmartSpend AI (EGP default)."""

from datetime import datetime


def format_currency(amount: float, currency: str = "EGP") -> str:
    """Format a numeric amount as currency (default EGP)."""
    return f"{currency} {amount:,.2f}"


def format_date(iso_string: str) -> str:
    """Format an ISO YYYY-MM-DD date string as 'Nov 22, 2026'."""
    dt = datetime.fromisoformat(iso_string[:10])
    return dt.strftime("%b %d, %Y").replace(" 0", " ")


def format_percent(value: float, total: float) -> str:
    """Format a percentage relative to total, guarding divide-by-zero."""
    if not total:
        return "0%"
    return f"{round((value / total) * 100)}%"
