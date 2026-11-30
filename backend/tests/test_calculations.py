"""Unit tests for backend.logic.calculations."""

import unittest
from logic.calculations import (
    calculate_recurring_schedule_expense,
    calculate_routine_monthly_expense,
    get_balance,
    get_by_category,
    get_days_in_month,
    get_month_calendar_stats,
    get_monthly_totals,
    get_top_category,
    get_total_expenses,
    get_total_income,
)

TX = [
    {"id": "1", "type": "income", "amount": 2000, "category": "Salary", "note": "Salary", "date": "2026-11-01"},
    {"id": "2", "type": "income", "amount": 500, "category": "Salary", "note": "Salary", "date": "2026-11-05"},
    {"id": "3", "type": "expense", "amount": 300, "category": "Food & Dining", "note": "Groceries", "date": "2026-11-10"},
    {"id": "4", "type": "expense", "amount": 150, "category": "Transport", "note": "Uber", "date": "2026-11-12"},
    {"id": "5", "type": "expense", "amount": 400, "category": "Food & Dining", "note": "Dining", "date": "2026-11-20"},
    {"id": "6", "type": "expense", "amount": 80, "category": "Entertainment", "note": "Movies", "date": "2026-10-15"},
]


class TestCalculations(unittest.TestCase):
    def test_totals_and_balance(self):
        self.assertEqual(get_total_income(TX), 2500)
        self.assertEqual(get_total_expenses(TX), 930)
        self.assertEqual(get_balance(TX), 1570)
        self.assertEqual(get_balance([]), 0)

    def test_by_category_and_top(self):
        grouped = get_by_category(TX)
        self.assertEqual(grouped[0], {"category": "Food & Dining", "total": 700.0})
        self.assertEqual(get_top_category(TX), "Food & Dining")
        self.assertIsNone(get_top_category([]))

    def test_monthly_totals(self):
        nov = get_monthly_totals(TX, 2026, 11)
        self.assertEqual(nov, {"income": 2500.0, "expenses": 850.0, "balance": 1650.0})

    def test_days_in_month_and_calendar_stats(self):
        self.assertEqual(get_days_in_month(2024, 2), 29)
        self.assertEqual(get_days_in_month(2025, 2), 28)
        self.assertEqual(get_days_in_month(2026, 11), 30)
        self.assertEqual(get_days_in_month(2026, 12), 31)

        nov_stats = get_month_calendar_stats(2026, 11)
        self.assertEqual(nov_stats["workdays"], 21)
        self.assertEqual(nov_stats["weekendDays"], 9)

    def test_routine_monthly_expense(self):
        res = calculate_routine_monthly_expense(20, 50, 2026, 11)
        self.assertEqual(res["workdayTotal"], 420.0)
        self.assertEqual(res["weekendTotal"], 450.0)
        self.assertEqual(res["monthlyProjectedTotal"], 870.0)

    def test_recurring_schedule_expense(self):
        schedule = [{"title": "Gym", "category": "Health", "cost": 10, "days": [1, 3, 5]}]
        counts = get_month_calendar_stats(2026, 11)["dayOfWeekCounts"]
        expected = counts[1] + counts[3] + counts[5]
        res = calculate_recurring_schedule_expense(schedule, 2026, 11)
        self.assertEqual(res["itemTotals"][0]["occurrences"], expected)
        self.assertEqual(res["grandTotal"], expected * 10)


if __name__ == "__main__":
    unittest.main()
