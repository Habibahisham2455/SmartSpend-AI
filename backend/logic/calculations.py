"""Pure financial and calendar calculation functions for SmartSpend AI."""

import calendar
from datetime import date
from typing import Any


def get_total_income(transactions: list[dict[str, Any]]) -> float:
    """Sum all income transaction amounts."""
    return sum(float(tx["amount"]) for tx in transactions if tx.get("type") == "income")


def get_total_expenses(transactions: list[dict[str, Any]]) -> float:
    """Sum all expense transaction amounts."""
    return sum(float(tx["amount"]) for tx in transactions if tx.get("type") == "expense")


def get_balance(transactions: list[dict[str, Any]]) -> float:
    """Calculate net balance: total income minus total expenses."""
    return get_total_income(transactions) - get_total_expenses(transactions)


def get_by_category(transactions: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Group expense transactions by category, sorted descending by total."""
    totals: dict[str, float] = {}
    for tx in transactions:
        if tx.get("type") == "expense":
            cat = tx.get("category", "Other")
            totals[cat] = totals.get(cat, 0.0) + float(tx["amount"])

    return sorted(
        [{"category": cat, "total": total} for cat, total in totals.items()],
        key=lambda item: item["total"],
        reverse=True,
    )


def get_monthly_totals(transactions: list[dict[str, Any]], year: int, month: int) -> dict[str, float]:
    """Get income, expenses, and balance filtered to a specific year and 1-indexed month."""
    filtered = []
    for tx in transactions:
        raw_date = str(tx.get("date", ""))[:10]
        try:
            d = date.fromisoformat(raw_date)
            if d.year == year and d.month == month:
                filtered.append(tx)
        except ValueError:
            continue

    income = get_total_income(filtered)
    expenses = get_total_expenses(filtered)
    return {"income": income, "expenses": expenses, "balance": income - expenses}


def get_top_category(transactions: list[dict[str, Any]]) -> str | None:
    """Return the category with highest expense spend, or None."""
    by_cat = get_by_category(transactions)
    return by_cat[0]["category"] if by_cat else None


def get_days_in_month(year: int, month: int) -> int:
    """Return exact number of days in a month (handles 28, 29, 30, and 31 days)."""
    return calendar.monthrange(year, month)[1]


def get_month_calendar_stats(year: int, month: int) -> dict[str, Any]:
    """Count workdays (Mon-Fri, 5 days), weekend/vacation days (Sat-Sun, 2 days), and weekday counts."""
    total_days = get_days_in_month(year, month)
    # Use JS-compatible weekday keys: 0 = Sunday, 1 = Monday ... 6 = Saturday
    day_of_week_counts = {i: 0 for i in range(7)}
    workdays = 0
    weekend_days = 0

    for day in range(1, total_days + 1):
        # Python weekday(): 0=Mon .. 4=Fri, 5=Sat, 6=Sun -> convert to 0=Sun..6=Sat
        py_wd = date(year, month, day).weekday()
        js_wd = (py_wd + 1) % 7
        day_of_week_counts[js_wd] += 1

        if js_wd in (0, 6):
            weekend_days += 1
        else:
            workdays += 1

    return {
        "totalDays": total_days,
        "workdays": workdays,
        "weekendDays": weekend_days,
        "dayOfWeekCounts": day_of_week_counts,
    }


def calculate_routine_monthly_expense(
    workday_daily_cost: float = 0.0,
    weekend_daily_cost: float = 0.0,
    year: int = 2026,
    month: int = 11,
) -> dict[str, Any]:
    """Multiply 5-day work cost and 2-day vacation cost by exact days in the given month."""
    stats = get_month_calendar_stats(year, month)
    workday_total = round(stats["workdays"] * float(workday_daily_cost or 0), 2)
    weekend_total = round(stats["weekendDays"] * float(weekend_daily_cost or 0), 2)
    monthly_projected_total = round(workday_total + weekend_total, 2)

    return {
        "totalDays": stats["totalDays"],
        "workdays": stats["workdays"],
        "weekendDays": stats["weekendDays"],
        "workdayTotal": workday_total,
        "weekendTotal": weekend_total,
        "monthlyProjectedTotal": monthly_projected_total,
    }


def calculate_recurring_schedule_expense(
    schedule_items: list[dict[str, Any]],
    year: int,
    month: int,
) -> dict[str, Any]:
    """Calculate monthly total for recurring items assigned to specific weekdays (0=Sun..6=Sat)."""
    counts = get_month_calendar_stats(year, month)["dayOfWeekCounts"]
    item_totals = []
    grand_total = 0.0

    for item in schedule_items:
        cost = float(item.get("cost") or 0)
        days = item.get("days") or []
        occurrences = sum(counts.get(d, 0) for d in days)
        total = round(occurrences * cost, 2)
        grand_total += total
        item_totals.append({
            "title": item.get("title", ""),
            "category": item.get("category", "Other"),
            "occurrences": occurrences,
            "cost": cost,
            "total": total,
        })

    return {
        "itemTotals": item_totals,
        "grandTotal": round(grand_total, 2),
    }
