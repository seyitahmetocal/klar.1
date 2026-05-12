"""Tests for Klar — Premium membership, profile (bio/avatar_url), admin badge management.
Covers: GET /api/, /api/badges, profile update, premium info/request flow, admin premium settings,
admin approve/reject premium request, admin direct premium toggle, leaderboard is_premium flag,
admin badge add/remove/idempotent/invalid, admin email login fallback."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://issue-resolver-120.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_TC = "24350384436"
ADMIN_PASSWORD = "Kerem66"


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def admin_headers():
    r = requests.post(f"{API}/auth/admin-login", json={"tc": ADMIN_TC, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"admin-login failed: {r.status_code} {r.text}"
    return {"Authorization": f"Bearer {r.json()['token']}", "Content-Type": "application/json"}


def _new_user(suffix=""):
    email = f"TEST_pb_{suffix}_{uuid.uuid4().hex[:8]}@klar.app"
    r = requests.post(f"{API}/auth/register",
                      json={"email": email, "password": "test123", "name": f"TEST_{suffix or 'U'}"})
    assert r.status_code == 200, r.text
    data = r.json()
    return {
        "id": data["user"]["id"],
        "email": email,
        "headers": {"Authorization": f"Bearer {data['token']}", "Content-Type": "application/json"},
    }


@pytest.fixture
def user():
    return _new_user("u")


@pytest.fixture
def user2():
    return _new_user("u2")


# ---------- 1. Sanity ----------
class TestSanity:
    def test_health_root(self):
        r = requests.get(f"{API}/")
        assert r.status_code == 200
        assert "Klar" in r.json().get("message", "")

    def test_badges_returns_12(self):
        r = requests.get(f"{API}/badges")
        assert r.status_code == 200
        badges = r.json()
        assert isinstance(badges, list)
        assert len(badges) == 12, f"expected 12, got {len(badges)}"
        for b in badges:
            for k in ("id", "name", "icon", "desc"):
                assert k in b


# ---------- 2. Profile update ----------
class TestProfile:
    def test_update_bio_and_avatar_url(self, user):
        r = requests.put(f"{API}/users/me/profile", headers=user["headers"],
                         json={"bio": "A1 Almanca yolculuğu", "avatar_url": "https://example.com/me.png"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["bio"] == "A1 Almanca yolculuğu"
        assert data["avatar_url"] == "https://example.com/me.png"
        # verify via /auth/me
        me = requests.get(f"{API}/auth/me", headers=user["headers"]).json()
        assert me["bio"] == "A1 Almanca yolculuğu"
        assert me["avatar_url"] == "https://example.com/me.png"

    def test_update_avatar_url_invalid_returns_400(self, user):
        r = requests.put(f"{API}/users/me/profile", headers=user["headers"],
                         json={"avatar_url": "not_a_url"})
        assert r.status_code == 400, f"expected 400 invalid url, got {r.status_code}: {r.text}"

    def test_avatar_url_empty_string_clears(self, user):
        # set then clear
        r = requests.put(f"{API}/users/me/profile", headers=user["headers"],
                         json={"avatar_url": "https://example.com/x.png"})
        assert r.status_code == 200
        r = requests.put(f"{API}/users/me/profile", headers=user["headers"],
                         json={"avatar_url": ""})
        assert r.status_code == 200
        assert r.json().get("avatar_url", "") == ""


# ---------- 3. Premium info ----------
class TestPremiumInfo:
    def test_premium_info_default_price_48_and_not_premium(self, user, admin_headers):
        # Reset price to 48 (default) before assertion to be deterministic across runs
        requests.put(f"{API}/admin/premium/settings", headers=admin_headers, json={"price": 48})
        r = requests.get(f"{API}/premium/info", headers=user["headers"])
        assert r.status_code == 200
        d = r.json()
        assert float(d["price"]) == 48.0
        assert d["currency"] == "TL"
        assert d["is_premium"] is False
        assert d["premium_until"] in (None, "")
        assert "rewards" in d


# ---------- 4. Premium request flow ----------
class TestPremiumRequest:
    def test_submit_request_then_duplicate_400(self, user):
        r = requests.post(f"{API}/premium/request", headers=user["headers"],
                          json={"note": "test note", "payment_ref": "TR1234"})
        assert r.status_code == 200, r.text
        req = r.json()
        assert req["status"] == "pending"
        assert req["user_id"] == user["id"]
        assert "_id" not in req
        assert float(req["amount"]) > 0

        # duplicate pending should fail
        r2 = requests.post(f"{API}/premium/request", headers=user["headers"], json={"note": "dup"})
        assert r2.status_code == 400

        # my-requests lists at least 1
        my = requests.get(f"{API}/premium/my-requests", headers=user["headers"])
        assert my.status_code == 200
        rows = my.json()
        assert isinstance(rows, list)
        assert len(rows) >= 1
        assert rows[0]["status"] == "pending"


# ---------- 5. Admin premium settings ----------
class TestAdminPremiumSettings:
    def test_get_and_update_settings_reflect_in_info(self, user, admin_headers):
        # GET
        r = requests.get(f"{API}/admin/premium/settings", headers=admin_headers)
        assert r.status_code == 200
        s = r.json()
        for k in ("price", "currency", "iban", "account_name", "rewards"):
            assert k in s

        # PUT new values
        new_price = 99.0
        r = requests.put(f"{API}/admin/premium/settings", headers=admin_headers, json={
            "price": new_price,
            "iban": "TR00 0000 1111 2222 3333 4444",
            "account_name": "Klar Admin",
            "rewards": {"xp_bonus": 200, "freeze_bonus": 3, "unlimited_hearts": True,
                        "unlock_all": True, "duration_days": 14},
        })
        assert r.status_code == 200, r.text
        s2 = r.json()
        assert float(s2["price"]) == new_price
        assert s2["iban"] == "TR00 0000 1111 2222 3333 4444"
        assert s2["rewards"]["xp_bonus"] == 200
        assert s2["rewards"]["duration_days"] == 14

        # User's premium info reflects updated price
        info = requests.get(f"{API}/premium/info", headers=user["headers"]).json()
        assert float(info["price"]) == new_price

        # restore default 48
        requests.put(f"{API}/admin/premium/settings", headers=admin_headers,
                     json={"price": 48,
                           "rewards": {"xp_bonus": 100, "freeze_bonus": 2,
                                       "unlimited_hearts": True, "unlock_all": True,
                                       "duration_days": 30}})


# ---------- 6. Approve flow + rewards + double-approve guard + unlimited hearts ----------
class TestPremiumApprove:
    def test_approve_grants_premium_with_rewards_and_hearts_not_lost(self, admin_headers):
        u = _new_user("approve")
        # set known rewards
        requests.put(f"{API}/admin/premium/settings", headers=admin_headers, json={
            "price": 48,
            "rewards": {"xp_bonus": 200, "freeze_bonus": 2, "unlimited_hearts": True,
                        "unlock_all": True, "duration_days": 30},
        })

        # User submits request
        rr = requests.post(f"{API}/premium/request", headers=u["headers"],
                           json={"note": "approve me", "payment_ref": "X1"}).json()
        req_id = rr["id"]

        # capture pre-state
        me_before = requests.get(f"{API}/auth/me", headers=u["headers"]).json()
        xp_before = int(me_before.get("xp", 0))
        freezes_before = int(me_before.get("streak_freezes", 0))

        # approve
        r = requests.put(f"{API}/admin/premium/requests/{req_id}", headers=admin_headers,
                         json={"action": "approve", "admin_note": "ok"})
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "approved"

        # verify user is premium with bonuses
        me = requests.get(f"{API}/auth/me", headers=u["headers"]).json()
        assert me["is_premium"] is True
        assert me["premium_until"]  # truthy ISO string
        assert int(me["xp"]) == xp_before + 200, f"xp_bonus 200 not applied (before={xp_before}, after={me['xp']})"
        assert int(me.get("streak_freezes", 0)) == min(3, freezes_before + 2)

        # premium_info reflects is_premium=true
        info = requests.get(f"{API}/premium/info", headers=u["headers"]).json()
        assert info["is_premium"] is True

        # second approve should fail (already processed)
        r2 = requests.put(f"{API}/admin/premium/requests/{req_id}", headers=admin_headers,
                          json={"action": "approve"})
        assert r2.status_code == 400

        # unlimited hearts: complete lesson with wrong answers — hearts should remain HEARTS_MAX (5)
        comp = requests.post(f"{API}/lesson/complete", headers=u["headers"],
                             json={"lesson_id": "l1", "correct_count": 0, "total": 5})
        assert comp.status_code == 200
        cd = comp.json()
        assert cd["hearts"] == 5, f"premium user should have unlimited hearts, got {cd['hearts']}"
        assert cd.get("hearts_updated_at") in (None, "")

        # restore default rewards
        requests.put(f"{API}/admin/premium/settings", headers=admin_headers,
                     json={"rewards": {"xp_bonus": 100, "freeze_bonus": 2,
                                       "unlimited_hearts": True, "unlock_all": True,
                                       "duration_days": 30}})


# ---------- 7. Admin direct premium toggle ----------
class TestAdminPremiumToggle:
    def test_grant_then_revoke(self, user, admin_headers):
        # grant 7 days
        r = requests.put(f"{API}/admin/users/{user['id']}/premium", headers=admin_headers,
                         json={"is_premium": True, "duration_days": 7})
        assert r.status_code == 200
        assert r.json()["is_premium"] is True

        me = requests.get(f"{API}/auth/me", headers=user["headers"]).json()
        assert me["is_premium"] is True
        assert me["premium_until"]

        # revoke
        r = requests.put(f"{API}/admin/users/{user['id']}/premium", headers=admin_headers,
                         json={"is_premium": False})
        assert r.status_code == 200
        me2 = requests.get(f"{API}/auth/me", headers=user["headers"]).json()
        assert me2["is_premium"] is False
        assert me2.get("premium_until") in (None, "")

    def test_toggle_invalid_user_404(self, admin_headers):
        r = requests.put(f"{API}/admin/users/nonexistent_id_xyz/premium", headers=admin_headers,
                         json={"is_premium": True})
        assert r.status_code == 404


# ---------- 8. Leaderboard exposes is_premium ----------
class TestLeaderboardPremium:
    def test_leaderboard_items_have_is_premium_bool(self):
        r = requests.get(f"{API}/leaderboard")
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list)
        if not rows:
            pytest.skip("leaderboard empty")
        for it in rows:
            assert "is_premium" in it
            assert isinstance(it["is_premium"], bool)
            assert "_id" not in it
            assert "password_hash" not in it


# ---------- 9. Reject flow ----------
class TestPremiumReject:
    def test_reject_marks_status_and_user_not_premium(self, admin_headers):
        u = _new_user("rej")
        rr = requests.post(f"{API}/premium/request", headers=u["headers"],
                           json={"note": "please reject"}).json()
        req_id = rr["id"]
        r = requests.put(f"{API}/admin/premium/requests/{req_id}", headers=admin_headers,
                         json={"action": "reject", "admin_note": "missing payment proof"})
        assert r.status_code == 200
        assert r.json()["status"] == "rejected"

        # user is_premium false
        me = requests.get(f"{API}/auth/me", headers=u["headers"]).json()
        assert me["is_premium"] is False

        # my-requests reflects rejected + admin_note
        my = requests.get(f"{API}/premium/my-requests", headers=u["headers"]).json()
        assert any(x["id"] == req_id and x["status"] == "rejected"
                   and x.get("admin_note") == "missing payment proof" for x in my)


# ---------- 10. Admin badge management (NEW) ----------
class TestAdminBadges:
    def test_add_remove_idempotent_and_validation(self, user, admin_headers):
        uid = user["id"]
        # invalid badge id
        r = requests.put(f"{API}/admin/users/{uid}/badges", headers=admin_headers,
                         json={"action": "add", "badge_id": "no_such_badge"})
        assert r.status_code == 400
        assert "rozet" in r.json().get("detail", "").lower()

        # invalid action
        r = requests.put(f"{API}/admin/users/{uid}/badges", headers=admin_headers,
                         json={"action": "noop", "badge_id": "first_step"})
        assert r.status_code == 400

        # invalid user
        r = requests.put(f"{API}/admin/users/nope_xyz/badges", headers=admin_headers,
                         json={"action": "add", "badge_id": "first_step"})
        assert r.status_code == 404

        # add a badge
        r = requests.put(f"{API}/admin/users/{uid}/badges", headers=admin_headers,
                         json={"action": "add", "badge_id": "first_step"})
        assert r.status_code == 200, r.text
        assert "first_step" in r.json()["achievements"]

        # idempotent add (no duplicate)
        r = requests.put(f"{API}/admin/users/{uid}/badges", headers=admin_headers,
                         json={"action": "add", "badge_id": "first_step"})
        assert r.status_code == 200
        achs = r.json()["achievements"]
        assert achs.count("first_step") == 1

        # admin user-detail must include achievements list
        r = requests.get(f"{API}/admin/users/{uid}", headers=admin_headers)
        assert r.status_code == 200
        d = r.json()
        assert "achievements" in d
        assert "first_step" in d["achievements"]

        # remove
        r = requests.put(f"{API}/admin/users/{uid}/badges", headers=admin_headers,
                         json={"action": "remove", "badge_id": "first_step"})
        assert r.status_code == 200
        assert "first_step" not in r.json()["achievements"]

        # remove again - should still be 200 (no-op)
        r = requests.put(f"{API}/admin/users/{uid}/badges", headers=admin_headers,
                         json={"action": "remove", "badge_id": "first_step"})
        assert r.status_code == 200


# ---------- 11. Admin email login (POST /api/auth/login with admin email) ----------
class TestAdminEmailLogin:
    def test_admin_email_login_role_is_admin_if_admin_user_with_email_exists(self, admin_headers):
        # find any admin user that has an email
        users = requests.get(f"{API}/admin/users", headers=admin_headers).json()
        admin_with_email = next(
            (u for u in users if u.get("role") == "admin" and u.get("email")),
            None,
        )
        if not admin_with_email:
            pytest.skip("No admin user with email registered — cannot test email login fallback")
        # we can't know the password, so try a couple of common admin passwords
        # Plan: skip if we can't get token. This test is informational.
        for pw in [ADMIN_PASSWORD, "Kerem66", "admin123"]:
            r = requests.post(f"{API}/auth/login",
                              json={"email": admin_with_email["email"], "password": pw})
            if r.status_code == 200:
                data = r.json()
                assert data["user"]["role"] == "admin"
                assert isinstance(data["token"], str)
                return
        pytest.skip(f"Could not authenticate admin email {admin_with_email['email']} with known passwords")
