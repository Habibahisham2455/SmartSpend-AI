"""Rule-based financial insight generator (deterministic rules, not an LLM)."""

from datetime import date
from typing import Any

from .budget import get_budget_status
from .calculations import get_days_in_month, get_top_category, get_total_income
from .formatters import format_currency


def get_insights(
    transactions: list[dict[str, Any]],
    budgets: dict[str, float],
    goals: list[dict[str, Any]],
    year: int,
    month: int,
) -> list[dict[str, str]]:
    """Generate rule-based financial tips for a given year and 1-indexed month."""
    _ = goals  # reserved for future goal-aware rules
    insights: list[dict[str, str]] = []
    idx = 1

    month_tx = []
    for tx in transactions:
        try:
            d = date.fromisoformat(str(tx.get("date", ""))[:10])
            if d.year == year and d.month == month:
                month_tx.append(tx)
        except ValueError:
            continue

    # Rule 1: Top spend category
    top_category = get_top_category(month_tx)
    if top_category:
        insights.append({
            "id": f"insight-{idx}",
            "type": "info",
            "message": f"Your biggest spend is {top_category} this month.",
        })
        idx += 1

    # Rule 2: Small purchases under 10 summing above 50
    small_total = sum(
        float(tx["amount"])
        for tx in month_tx
        if tx.get("type") == "expense" and float(tx["amount"]) < 10
    )
    if small_total > 50:
        insights.append({
            "id": f"insight-{idx}",
            "type": "warning",
            "message": f"Small purchases under 10 added up to {format_currency(small_total)} this month.",
        })
        idx += 1

    # Rule 3: Projected month-end overspend pace
    today = date.today()
    days_in_month = get_days_in_month(year, month)
    if today.year == year and today.month == month:
        days_elapsed = max(today.day, 1)
    else:
        days_elapsed = days_in_month

    total_spent = sum(float(tx["amount"]) for tx in month_tx if tx.get("type") == "expense")
    projected_spend = (total_spent / days_elapsed) * days_in_month
    total_income = get_total_income(month_tx)

    if projected_spend > total_income:
        overspend = projected_spend - total_income
        insights.append({
            "id": f"insight-{idx}",
            "type": "danger",
            "message": f"At this pace you may overspend by {format_currency(overspend)} by month end.",
        })
        idx += 1

    # Rule 4: Per-category budget warnings/danger alerts
    if budgets:
        for item in get_budget_status(transactions, budgets, year, month):
            if item["status"] == "warning":
                insights.append({
                    "id": f"insight-{idx}",
                    "type": "warning",
                    "message": f"You've used {round(item['percent'])}% of your {item['category']} budget.",
                })
                idx += 1
            elif item["status"] == "danger":
                insights.append({
                    "id": f"insight-{idx}",
                    "type": "danger",
                    "message": f"You've exceeded your {item['category']} budget ({round(item['percent'])}% used).",
                })
                idx += 1

    return insights
