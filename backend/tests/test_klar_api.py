import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://issue-resolver-120.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

# Unique test user per session
TEST_EMAIL = f"test_{uuid.uuid4().hex[:8]}@klar.app"
TEST_PASSWORD = "test123"
TEST_NAME = "Test User"


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def auth(session):
    """Register new user and return token + user."""
    r = session.post(f"{API}/auth/register", json={
        "email": TEST_EMAIL, "password": TEST_PASSWORD, "name": TEST_NAME
    })
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and "user" in data
    return data


# ----- Health -----
def test_health(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    assert "Klar" in r.json().get("message", "")


# ----- Course -----
def test_course_has_12_units(session):
    r = session.get(f"{API}/course")
    assert r.status_code == 200
    data = r.json()
    units = data.get("units") if isinstance(data, dict) else data
    assert isinstance(units, list)
    assert len(units) == 12, f"expected 12 units, got {len(units)}"
    titles = [u.get("title", "") for u in units]
    expected = ["Selamlaşma", "Sayılar", "Aile", "Yiyecek", "Günlük"]
    for kw in expected:
        assert any(kw in t for t in titles), f"missing unit containing '{kw}' in {titles}"


# ----- Auth -----
def test_register_duplicate_returns_400(session, auth):
    r = session.post(f"{API}/auth/register", json={
        "email": TEST_EMAIL, "password": TEST_PASSWORD, "name": TEST_NAME
    })
    assert r.status_code == 400


def test_login_success(session, auth):
    r = session.post(f"{API}/auth/login", json={"email": TEST_EMAIL, "password": TEST_PASSWORD})
    assert r.status_code == 200
    data = r.json()
    assert data["user"]["email"] == TEST_EMAIL
    assert "token" in data


def test_login_wrong_password(session, auth):
    r = session.post(f"{API}/auth/login", json={"email": TEST_EMAIL, "password": "wrongpass"})
    assert r.status_code == 401


def test_me_with_bearer(session, auth):
    headers = {"Authorization": f"Bearer {auth['token']}"}
    r = requests.get(f"{API}/auth/me", headers=headers)
    assert r.status_code == 200
    assert r.json()["email"] == TEST_EMAIL


def test_me_unauthorized():
    r = requests.get(f"{API}/auth/me")
    assert r.status_code == 401


def test_logout(session):
    r = session.post(f"{API}/auth/logout")
    assert r.status_code == 200


# ----- Lesson -----
def test_get_lesson_l1_authed(auth):
    headers = {"Authorization": f"Bearer {auth['token']}"}
    r = requests.get(f"{API}/lesson/l1", headers=headers)
    assert r.status_code == 200
    data = r.json()
    assert "exercises" in data
    assert len(data["exercises"]) >= 1


def test_get_lesson_unauthorized():
    r = requests.get(f"{API}/lesson/l1")
    assert r.status_code == 401


def test_complete_lesson_updates_user(auth):
    headers = {"Authorization": f"Bearer {auth['token']}"}
    r = requests.post(f"{API}/lesson/complete",
                      json={"lesson_id": "l1", "correct_count": 5, "total": 5},
                      headers=headers)
    assert r.status_code == 200
    data = r.json()
    assert data["xp"] > 0
    assert data["streak"] >= 1
    assert "l1" in data["completed_lessons"]
    # verify persistence via /me
    me = requests.get(f"{API}/auth/me", headers=headers).json()
    assert me["xp"] == data["xp"]
    assert "l1" in me["completed_lessons"]


# ----- Leaderboard -----
def test_leaderboard_no_id_leak(session):
    r = session.get(f"{API}/leaderboard")
    assert r.status_code == 200
    items = r.json()
    assert isinstance(items, list)
    for it in items:
        assert "_id" not in it
        assert "password_hash" not in it
    if len(items) > 1:
        xps = [i.get("xp", 0) for i in items]
        assert xps == sorted(xps, reverse=True)


# ----- Tutor (AI - slow) -----
def test_tutor_chat_and_history(auth):
    headers = {"Authorization": f"Bearer {auth['token']}"}
    r = requests.post(f"{API}/tutor/chat",
                      json={"message": "Merhaba, Almanca öğrenmek istiyorum"},
                      headers=headers, timeout=60)
    assert r.status_code == 200, f"tutor chat failed: {r.text}"
    data = r.json()
    assert "reply" in data and len(data["reply"]) > 0

    # history
    h = requests.get(f"{API}/tutor/history", headers=headers, timeout=30)
    assert h.status_code == 200
    msgs = h.json()
    assert len(msgs) >= 2
    roles = [m["role"] for m in msgs]
    assert "user" in roles and "assistant" in roles
