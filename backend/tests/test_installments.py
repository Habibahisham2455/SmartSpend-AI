"""Tests for installment logic and API endpoints."""

import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

from fastapi.testclient import TestClient

import main
from logic.installments import (
    days_until_due,
    get_due_soon,
    get_installment_alerts,
    get_overdue,
    is_paid,
)


class TestInstallmentLogic(unittest.TestCase):
    """Unit tests for logic/installments.py helper functions."""

    def test_days_until_due_future(self):
        today = date(2026, 12, 1)
        self.assertEqual(days_until_due("2026-12-15", today), 14)

    def test_days_until_due_past(self):
        today = date(2026, 12, 15)
        self.assertEqual(days_until_due("2026-12-01", today), -14)

    def test_days_until_due_today(self):
        today = date(2026, 12, 1)
        self.assertEqual(days_until_due("2026-12-01", today), 0)

    def test_is_paid(self):
        self.assertTrue(is_paid({"status": "paid"}))
        self.assertFalse(is_paid({"status": "unpaid"}))
        self.assertFalse(is_paid({}))

    def test_get_due_soon_filters_correctly(self):
        today = date(2026, 12, 1)
        installments = [
            {"id": "a", "title": "Rent", "amount": 5000, "endDate": "2026-12-05", "status": "unpaid"},
            {"id": "b", "title": "Car", "amount": 3000, "endDate": "2026-12-20", "status": "unpaid"},
            {"id": "c", "title": "Phone", "amount": 500, "endDate": "2026-12-03", "status": "paid"},
        ]
        results = get_due_soon(installments, days=7, today=today)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["id"], "a")
        self.assertEqual(results[0]["daysRemaining"], 4)

    def test_get_overdue(self):
        today = date(2026, 12, 15)
        installments = [
            {"id": "a", "title": "Rent", "amount": 5000, "endDate": "2026-12-01", "status": "unpaid"},
            {"id": "b", "title": "Car", "amount": 3000, "endDate": "2026-12-20", "status": "unpaid"},
        ]
        results = get_overdue(installments, today=today)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["id"], "a")
        self.assertEqual(results[0]["daysOverdue"], 14)

    def test_alerts_urgent_and_warning(self):
        today = date(2026, 12, 1)
        installments = [
            {"id": "a", "title": "Rent", "amount": 5000, "endDate": "2026-12-05", "status": "unpaid", "alertDays": 7},
            {"id": "b", "title": "Car", "amount": 3000, "endDate": "2026-12-12", "status": "unpaid", "alertDays": 14},
            {"id": "c", "title": "Internet", "amount": 200, "endDate": "2026-12-12", "status": "unpaid", "alertDays": 7},
            {"id": "d", "title": "Gym", "amount": 400, "endDate": "2027-01-15", "status": "unpaid", "alertDays": 14},
        ]
        alerts = get_installment_alerts(installments, today=today)
        self.assertEqual(len(alerts), 2)
        self.assertEqual(alerts[0]["severity"], "urgent")  # 4 days (within 7d)
        self.assertEqual(alerts[1]["severity"], "warning")  # 11 days (within 14d alertDays)

    def test_alerts_excludes_paid(self):
        today = date(2026, 12, 1)
        installments = [
            {"id": "a", "title": "Rent", "amount": 5000, "endDate": "2026-12-05", "status": "paid"},
        ]
        alerts = get_installment_alerts(installments, today=today)
        self.assertEqual(len(alerts), 0)


class TestInstallmentAPI(unittest.TestCase):
    """Integration tests for installment FastAPI endpoints."""

    def setUp(self):
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.orig_data_file = main.DATA_FILE
        main.DATA_FILE = Path(self.tmp_dir.name) / "test_data.json"
        self.client = TestClient(main.app)

    def tearDown(self):
        main.DATA_FILE = self.orig_data_file
        self.tmp_dir.cleanup()

    def test_add_installment(self):
        resp = self.client.post(
            "/api/installments",
            json={"title": "Rent", "amount": 5000, "endDate": "2026-12-15", "alertDays": 14},
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["title"], "Rent")
        self.assertEqual(data["amount"], 5000.0)
        self.assertEqual(data["alertDays"], 14)
        self.assertEqual(data["status"], "unpaid")
        self.assertIsNotNone(data["id"])

    def test_list_installments(self):
        self.client.post("/api/installments", json={"title": "A", "amount": 100, "endDate": "2026-12-15"})
        self.client.post("/api/installments", json={"title": "B", "amount": 200, "endDate": "2026-12-20"})
        resp = self.client.get("/api/installments")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(len(resp.json()), 2)

    def test_mark_paid(self):
        create_resp = self.client.post(
            "/api/installments",
            json={"title": "Car", "amount": 3000, "endDate": "2026-12-25"},
        )
        inst_id = create_resp.json()["id"]
        pay_resp = self.client.patch(f"/api/installments/{inst_id}/pay")
        self.assertEqual(pay_resp.status_code, 200)
        self.assertEqual(pay_resp.json()["status"], "paid")
        self.assertIsNotNone(pay_resp.json()["paidDate"])

    def test_delete_installment(self):
        create_resp = self.client.post(
            "/api/installments",
            json={"title": "Phone", "amount": 500, "endDate": "2026-12-10"},
        )
        inst_id = create_resp.json()["id"]
        del_resp = self.client.delete(f"/api/installments/{inst_id}")
        self.assertEqual(del_resp.status_code, 200)
        # Verify it's gone
        list_resp = self.client.get("/api/installments")
        self.assertEqual(len(list_resp.json()), 0)

    def test_mark_paid_not_found(self):
        resp = self.client.patch("/api/installments/nonexistent/pay")
        self.assertEqual(resp.status_code, 404)

    def test_update_installment(self):
        create_resp = self.client.post(
            "/api/installments",
            json={"title": "Car", "amount": 3000, "endDate": "2026-12-25", "alertDays": 7},
        )
        inst_id = create_resp.json()["id"]
        upd_resp = self.client.patch(
            f"/api/installments/{inst_id}",
            json={"title": "Car Loan", "amount": 3500, "endDate": "2027-01-05", "alertDays": 14},
        )
        self.assertEqual(upd_resp.status_code, 200)
        updated = upd_resp.json()
        self.assertEqual(updated["title"], "Car Loan")
        self.assertEqual(updated["amount"], 3500.0)
        self.assertEqual(updated["endDate"], "2027-01-05")
        self.assertEqual(updated["alertDays"], 14)

    def test_update_installment_not_found(self):
        resp = self.client.patch("/api/installments/nonexistent", json={"title": "Updated"})
        self.assertEqual(resp.status_code, 404)


if __name__ == "__main__":
    unittest.main()
