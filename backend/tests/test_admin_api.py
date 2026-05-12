"""Admin API tests for Klar — admin auth, course CRUD, users, stats, announcements."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://issue-resolver-120.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_TC = "24350384436"
ADMIN_PASSWORD = "Kerem66"


@pytest.fixture(scope="session")
def admin_token():
    r = requests.post(f"{API}/auth/admin-login", json={"tc": ADMIN_TC, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"admin-login failed: {r.status_code} {r.text}"
    data = r.json()
    assert data["role"] == "admin"
    assert "token" in data
    return data["token"]


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def regular_user():
    """Register a plain user for admin user-management tests."""
    email = f"TEST_admin_user_{uuid.uuid4().hex[:8]}@klar.app"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": "test123", "name": "TEST AdminTarget"})
    assert r.status_code == 200
    return r.json()


# ----- Admin Auth -----
class TestAdminAuth:
    def test_admin_login_wrong_creds_401(self):
        r = requests.post(f"{API}/auth/admin-login", json={"tc": "00000000000", "password": "bad"})
        assert r.status_code == 401

    def test_admin_login_wrong_password_401(self):
        r = requests.post(f"{API}/auth/admin-login", json={"tc": ADMIN_TC, "password": "wrong"})
        assert r.status_code == 401

    def test_admin_login_success(self, admin_token):
        assert isinstance(admin_token, str) and len(admin_token) > 20

    def test_admin_me_with_bearer(self, admin_headers):
        r = requests.get(f"{API}/admin/me", headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["role"] == "admin"

    def test_admin_me_without_token_401(self):
        r = requests.get(f"{API}/admin/me")
        assert r.status_code == 401


# ----- Admin Stats -----
class TestAdminStats:
    def test_stats_shape_and_counts(self, admin_headers):
        r = requests.get(f"{API}/admin/stats", headers=admin_headers)
        assert r.status_code == 200
        s = r.json()
        for k in ["total_users", "active_today", "total_units", "total_lessons",
                  "avg_xp", "total_xp", "total_completed_lessons", "top_lessons"]:
            assert k in s, f"missing key {k}"
        assert s["total_units"] == 12, f"expected 12 units, got {s['total_units']}"
        assert s["total_lessons"] == 20, f"expected 20 lessons, got {s['total_lessons']}"
        assert isinstance(s["top_lessons"], list)


# ----- Admin Course (Units / Lessons CRUD) -----
class TestAdminCourse:
    def test_admin_course_returns_units_with_exercises(self, admin_headers):
        r = requests.get(f"{API}/admin/course", headers=admin_headers)
        assert r.status_code == 200
        data = r.json()
        assert "units" in data and len(data["units"]) >= 12
        # admin course must include exercises
        first_unit = data["units"][0]
        assert "lessons" in first_unit and len(first_unit["lessons"]) > 0
        assert "exercises" in first_unit["lessons"][0]

    def test_public_course_excludes_exercises(self):
        r = requests.get(f"{API}/course")
        assert r.status_code == 200
        units = r.json()["units"]
        assert len(units) == 12
        # public summary must not include exercises field
        l = units[0]["lessons"][0]
        assert "exercises" not in l

    def test_admin_get_lesson_with_exercises(self, admin_headers):
        r = requests.get(f"{API}/admin/lessons/l1", headers=admin_headers)
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == "l1"
        assert isinstance(data.get("exercises"), list) and len(data["exercises"]) >= 1

    def test_unit_crud_full_cycle(self, admin_headers):
        # CREATE
        r = requests.post(f"{API}/admin/units", headers=admin_headers,
                          json={"title": "TEST_Unit_X", "icon": "star", "color": "primary"})
        assert r.status_code == 200
        unit = r.json()
        assert unit["title"] == "TEST_Unit_X"
        unit_id = unit["id"]

        # UPDATE
        r = requests.put(f"{API}/admin/units/{unit_id}", headers=admin_headers,
                         json={"title": "TEST_Unit_X_Renamed"})
        assert r.status_code == 200

        # Verify update via admin/course
        r = requests.get(f"{API}/admin/course", headers=admin_headers)
        u = next((u for u in r.json()["units"] if u["id"] == unit_id), None)
        assert u and u["title"] == "TEST_Unit_X_Renamed"

        # CREATE LESSON under this unit
        r = requests.post(f"{API}/admin/lessons", headers=admin_headers, json={
            "unit_id": unit_id, "title": "TEST_Lesson_A", "xp": 20,
            "exercises": [{"type": "mc", "prompt": "Hallo?", "options": ["Hi", "Bye"], "answer": "Hi"}]
        })
        assert r.status_code == 200
        lesson_id = r.json()["id"]

        # UPDATE LESSON
        r = requests.put(f"{API}/admin/lessons/{lesson_id}", headers=admin_headers,
                         json={"title": "TEST_Lesson_A_Renamed", "xp": 25})
        assert r.status_code == 200
        r = requests.get(f"{API}/admin/lessons/{lesson_id}", headers=admin_headers)
        assert r.json()["title"] == "TEST_Lesson_A_Renamed"
        assert r.json()["xp"] == 25

        # DELETE UNIT cascades lessons
        r = requests.delete(f"{API}/admin/units/{unit_id}", headers=admin_headers)
        assert r.status_code == 200
        r = requests.get(f"{API}/admin/lessons/{lesson_id}", headers=admin_headers)
        assert r.status_code == 404, "lesson should be cascaded"


# ----- Admin Users -----
class TestAdminUsers:
    def test_list_users_sorted_by_xp(self, admin_headers):
        r = requests.get(f"{API}/admin/users", headers=admin_headers)
        assert r.status_code == 200
        users = r.json()
        assert isinstance(users, list)
        if len(users) > 1:
            xps = [u.get("xp", 0) for u in users]
            assert xps == sorted(xps, reverse=True)
        for u in users:
            assert "password_hash" not in u
            assert "_id" not in u

    def test_user_detail_and_update(self, admin_headers, regular_user):
        uid = regular_user["user"]["id"]
        # detail
        r = requests.get(f"{API}/admin/users/{uid}", headers=admin_headers)
        assert r.status_code == 200
        detail = r.json()
        assert detail["id"] == uid
        assert "completed_lessons" in detail
        assert "tutor_message_count" in detail

        # update
        r = requests.put(f"{API}/admin/users/{uid}", headers=admin_headers,
                         json={"xp": 999, "streak": 5, "hearts": 3, "name": "TEST_Renamed"})
        assert r.status_code == 200
        r = requests.get(f"{API}/admin/users/{uid}", headers=admin_headers)
        d = r.json()
        assert d["xp"] == 999 and d["streak"] == 5 and d["hearts"] == 3 and d["name"] == "TEST_Renamed"

    def test_user_tutor_history(self, admin_headers, regular_user):
        uid = regular_user["user"]["id"]
        r = requests.get(f"{API}/admin/users/{uid}/tutor", headers=admin_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_delete_user_cascades(self, admin_headers):
        # create disposable user
        email = f"TEST_del_{uuid.uuid4().hex[:8]}@klar.app"
        r = requests.post(f"{API}/auth/register", json={"email": email, "password": "test123", "name": "TEST_Del"})
        uid = r.json()["user"]["id"]
        r = requests.delete(f"{API}/admin/users/{uid}", headers=admin_headers)
        assert r.status_code == 200
        r = requests.get(f"{API}/admin/users/{uid}", headers=admin_headers)
        assert r.status_code == 404


# ----- Announcement -----
class TestAnnouncement:
    def test_announcement_set_and_get_public(self, admin_headers):
        text = f"TEST_Announce_{uuid.uuid4().hex[:6]}"
        r = requests.put(f"{API}/admin/announcement", headers=admin_headers,
                         json={"text": text, "active": True})
        assert r.status_code == 200

        # public GET
        r = requests.get(f"{API}/announcement")
        assert r.status_code == 200
        data = r.json()
        assert data["text"] == text
        assert data["active"] is True

        # toggle off
        r = requests.put(f"{API}/admin/announcement", headers=admin_headers,
                         json={"text": text, "active": False})
        assert r.status_code == 200
        r = requests.get(f"{API}/announcement")
        assert r.json()["active"] is False


# ----- Lesson Complete (bug-fix verification) -----
class TestLessonCompleteFix:
    """Ensures backend accepts correct_count <= total without error.
    The 'Kayıt Başarısız' bug was a frontend double-count issue; backend should be fine for any value."""

    @pytest.fixture
    def user_headers(self):
        email = f"TEST_lcomp_{uuid.uuid4().hex[:8]}@klar.app"
        r = requests.post(f"{API}/auth/register", json={"email": email, "password": "test123", "name": "TEST_LComp"})
        assert r.status_code == 200
        return {"Authorization": f"Bearer {r.json()['token']}", "Content-Type": "application/json"}

    def test_complete_with_all_correct(self, user_headers):
        r = requests.post(f"{API}/lesson/complete", headers=user_headers,
                          json={"lesson_id": "l1", "correct_count": 5, "total": 5})
        assert r.status_code == 200
        d = r.json()
        assert d["earned_xp"] > 0
        assert "l1" in d["completed_lessons"]

    def test_complete_with_partial_correct(self, user_headers):
        r = requests.post(f"{API}/lesson/complete", headers=user_headers,
                          json={"lesson_id": "l1", "correct_count": 3, "total": 5})
        assert r.status_code == 200

    def test_complete_unknown_lesson_404(self, user_headers):
        r = requests.post(f"{API}/lesson/complete", headers=user_headers,
                          json={"lesson_id": "unknown_xyz", "correct_count": 1, "total": 1})
        assert r.status_code == 404
