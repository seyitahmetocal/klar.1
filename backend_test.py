#!/usr/bin/env python3
"""
Comprehensive backend test for Klar app - NEW FEATURES TEST
Tests new backend changes: is_admin field, Unit.level, admin promote/demote, AI Tutor clear history
"""

import requests
import json
import time
from datetime import datetime

# Backend URL from frontend/.env
BASE_URL = "https://issue-resolver-120.preview.emergentagent.com/api"

# Admin credentials from test_credentials.md
ADMIN_TC = "24350384436"
ADMIN_PASSWORD = "Kerem66"

# Test results tracking
test_results = {
    "passed": [],
    "failed": [],
    "warnings": []
}

def log_pass(test_name):
    print(f"✅ PASS: {test_name}")
    test_results["passed"].append(test_name)

def log_fail(test_name, reason):
    print(f"❌ FAIL: {test_name}")
    print(f"   Reason: {reason}")
    test_results["failed"].append({"test": test_name, "reason": reason})

def log_warning(test_name, reason):
    print(f"⚠️  WARNING: {test_name}")
    print(f"   Reason: {reason}")
    test_results["warnings"].append({"test": test_name, "reason": reason})

def print_response_error(response):
    """Helper to print response details on error"""
    print(f"   Status: {response.status_code}")
    try:
        print(f"   Response: {response.text}")
    except:
        print(f"   Response: <unable to decode>")

print("=" * 80)
print("KLAR BACKEND TEST SUITE - NEW FEATURES")
print("=" * 80)
print(f"Backend URL: {BASE_URL}")
print(f"Test started at: {datetime.now().isoformat()}")
print("=" * 80)

# Global variables for test data
user_token = None
user_id = None
admin_token = None
first_lesson_id = None
second_lesson_id = None
lesson_total_exercises = 0
test_unit_id = None
promoted_user_id = None
promoted_user_token = None

# ============================================================================
# 1. SANITY CHECK
# ============================================================================
print("\n[1] SANITY CHECK")
print("-" * 80)

try:
    response = requests.get(f"{BASE_URL}/", timeout=10)
    if response.status_code == 200:
        data = response.json()
        if data.get("message") == "Klar API hazır 🌟":
            log_pass("Sanity check - API root endpoint")
        else:
            log_fail("Sanity check - API root endpoint", f"Unexpected message: {data.get('message')}")
    else:
        log_fail("Sanity check - API root endpoint", f"Status {response.status_code}")
        print_response_error(response)
except Exception as e:
    log_fail("Sanity check - API root endpoint", str(e))

# ============================================================================
# 2. NEW FEATURE: is_admin field on user - REGISTER
# ============================================================================
print("\n[2] NEW FEATURE: is_admin field - REGISTER")
print("-" * 80)

# Generate unique email for this test run
test_email = f"test_{int(time.time())}@klar.app"
test_password = "TestPass123"
test_name = "Test Kullanıcı"

try:
    response = requests.post(
        f"{BASE_URL}/auth/register",
        json={"email": test_email, "password": test_password, "name": test_name},
        timeout=10
    )
    if response.status_code == 200:
        data = response.json()
        if "user" in data and "token" in data:
            user = data["user"]
            user_token = data["token"]
            user_id = user.get("id")
            
            # Check is_admin field
            if "is_admin" in user:
                if user["is_admin"] == False:
                    log_pass("Register - user.is_admin == false")
                else:
                    log_fail("Register - user.is_admin == false", f"is_admin = {user['is_admin']}")
            else:
                log_fail("Register - user.is_admin field exists", f"User data: {user}")
        else:
            log_fail("Register - response structure", f"Missing user or token: {data}")
    else:
        log_fail("Register", f"Status {response.status_code}")
        print_response_error(response)
except Exception as e:
    log_fail("Register", str(e))

# ============================================================================
# 3. NEW FEATURE: is_admin field on user - LOGIN
# ============================================================================
print("\n[3] NEW FEATURE: is_admin field - LOGIN")
print("-" * 80)

try:
    response = requests.post(
        f"{BASE_URL}/auth/login",
        json={"email": test_email, "password": test_password},
        timeout=10
    )
    if response.status_code == 200:
        data = response.json()
        if "token" in data and "user" in data:
            user_token = data["token"]
            user = data["user"]
            
            # Check is_admin field
            if "is_admin" in user:
                log_pass("Login - user.is_admin field exists")
                if user["is_admin"] == False:
                    log_pass("Login - user.is_admin == false (normal user)")
                else:
                    log_fail("Login - user.is_admin value", f"Expected false, got {user['is_admin']}")
            else:
                log_fail("Login - user.is_admin field exists", f"User data: {user}")
        else:
            log_fail("Login - response structure", f"Response: {data}")
    else:
        log_fail("Login", f"Status {response.status_code}")
        print_response_error(response)
except Exception as e:
    log_fail("Login", str(e))

# ============================================================================
# 4. NEW FEATURE: is_admin field on user - /auth/me
# ============================================================================
print("\n[4] NEW FEATURE: is_admin field - /auth/me")
print("-" * 80)

if user_token:
    try:
        response = requests.get(
            f"{BASE_URL}/auth/me",
            headers={"Authorization": f"Bearer {user_token}"},
            timeout=10
        )
        if response.status_code == 200:
            user = response.json()
            if "is_admin" in user:
                log_pass("Auth/me - user.is_admin field exists")
                if user["is_admin"] == False:
                    log_pass("Auth/me - user.is_admin == false")
                else:
                    log_fail("Auth/me - user.is_admin value", f"Expected false, got {user['is_admin']}")
            else:
                log_fail("Auth/me - user.is_admin field exists", f"User data: {user}")
        else:
            log_fail("Auth/me", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Auth/me", str(e))
else:
    log_fail("Auth/me", "No user token available")

# ============================================================================
# 5. ADMIN LOGIN (for subsequent tests)
# ============================================================================
print("\n[5] ADMIN LOGIN")
print("-" * 80)

try:
    response = requests.post(
        f"{BASE_URL}/auth/admin-login",
        json={"tc": ADMIN_TC, "password": ADMIN_PASSWORD},
        timeout=10
    )
    if response.status_code == 200:
        data = response.json()
        if data.get("role") == "admin" and "token" in data:
            admin_token = data["token"]
            log_pass("Admin login - successful with admin role")
        else:
            log_fail("Admin login - role/token", f"Response: {data}")
    else:
        log_fail("Admin login", f"Status {response.status_code}")
        print_response_error(response)
except Exception as e:
    log_fail("Admin login", str(e))

# ============================================================================
# 6. NEW FEATURE: Unit.level - GET /api/course
# ============================================================================
print("\n[6] NEW FEATURE: Unit.level - GET /api/course")
print("-" * 80)

try:
    response = requests.get(f"{BASE_URL}/course", timeout=10)
    if response.status_code == 200:
        course = response.json()
        units = course.get("units", [])
        
        if units:
            all_have_level = True
            for unit in units:
                if "level" not in unit:
                    all_have_level = False
                    log_fail("Course - unit has level field", f"Unit {unit.get('id')} missing level: {unit}")
                    break
            
            if all_have_level:
                log_pass("Course - all units have 'level' field")
                # Check if all are A1 (as per seed)
                all_a1 = all(u.get("level") == "A1" for u in units)
                if all_a1:
                    log_pass("Course - all units have level='A1' (seed default)")
                else:
                    log_pass("Course - units have level field (various levels)")
            
            # Get first lesson ID for later tests
            if units and units[0].get("lessons"):
                first_lesson_id = units[0]["lessons"][0]["id"]
                if len(units[0]["lessons"]) > 1:
                    second_lesson_id = units[0]["lessons"][1]["id"]
                elif len(units) > 1 and units[1].get("lessons"):
                    second_lesson_id = units[1]["lessons"][0]["id"]
        else:
            log_fail("Course - units exist", "No units in course")
    else:
        log_fail("Course", f"Status {response.status_code}")
        print_response_error(response)
except Exception as e:
    log_fail("Course", str(e))

# ============================================================================
# 7. NEW FEATURE: Unit.level - POST /api/admin/units
# ============================================================================
print("\n[7] NEW FEATURE: Unit.level - POST /api/admin/units")
print("-" * 80)

if admin_token:
    try:
        response = requests.post(
            f"{BASE_URL}/admin/units",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"title": "Test B1 Unit", "icon": "star", "color": "primary", "level": "B1"},
            timeout=10
        )
        if response.status_code in [200, 201]:
            unit = response.json()
            test_unit_id = unit.get("id")
            
            if "level" in unit:
                if unit["level"] == "B1":
                    log_pass("Admin create unit - response has level='B1'")
                else:
                    log_fail("Admin create unit - level value", f"Expected 'B1', got '{unit['level']}'")
            else:
                log_fail("Admin create unit - level field", f"Response: {unit}")
            
            print(f"   Created test unit ID: {test_unit_id}")
        else:
            log_fail("Admin create unit", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin create unit", str(e))
else:
    log_fail("Admin create unit", "No admin token available")

# ============================================================================
# 8. NEW FEATURE: Unit.level - GET /api/admin/course (verify B1)
# ============================================================================
print("\n[8] NEW FEATURE: Unit.level - GET /api/admin/course (verify B1)")
print("-" * 80)

if admin_token and test_unit_id:
    try:
        response = requests.get(
            f"{BASE_URL}/admin/course",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=10
        )
        if response.status_code == 200:
            course = response.json()
            units = course.get("units", [])
            
            # Find our test unit
            test_unit = next((u for u in units if u.get("id") == test_unit_id), None)
            if test_unit:
                if test_unit.get("level") == "B1":
                    log_pass("Admin course - test unit has level='B1'")
                else:
                    log_fail("Admin course - test unit level", f"Expected 'B1', got '{test_unit.get('level')}'")
            else:
                log_fail("Admin course - test unit exists", f"Unit {test_unit_id} not found in course")
        else:
            log_fail("Admin course", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin course", str(e))
else:
    log_fail("Admin course", "No admin token or test unit ID")

# ============================================================================
# 9. NEW FEATURE: Unit.level - PUT /api/admin/units/{id} (change to B2)
# ============================================================================
print("\n[9] NEW FEATURE: Unit.level - PUT /api/admin/units/{id} (change to B2)")
print("-" * 80)

if admin_token and test_unit_id:
    try:
        response = requests.put(
            f"{BASE_URL}/admin/units/{test_unit_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"level": "B2"},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            if data.get("ok") == True:
                log_pass("Admin update unit - level changed to B2 (ok=true)")
            else:
                log_fail("Admin update unit - response", f"Response: {data}")
        else:
            log_fail("Admin update unit", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin update unit", str(e))
else:
    log_fail("Admin update unit", "No admin token or test unit ID")

# ============================================================================
# 10. NEW FEATURE: Unit.level - GET /api/admin/course (verify B2)
# ============================================================================
print("\n[10] NEW FEATURE: Unit.level - GET /api/admin/course (verify B2)")
print("-" * 80)

if admin_token and test_unit_id:
    try:
        response = requests.get(
            f"{BASE_URL}/admin/course",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=10
        )
        if response.status_code == 200:
            course = response.json()
            units = course.get("units", [])
            
            # Find our test unit
            test_unit = next((u for u in units if u.get("id") == test_unit_id), None)
            if test_unit:
                if test_unit.get("level") == "B2":
                    log_pass("Admin course - test unit level updated to 'B2'")
                else:
                    log_fail("Admin course - test unit level", f"Expected 'B2', got '{test_unit.get('level')}'")
            else:
                log_fail("Admin course - test unit exists", f"Unit {test_unit_id} not found")
        else:
            log_fail("Admin course", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin course", str(e))
else:
    log_fail("Admin course", "No admin token or test unit ID")

# ============================================================================
# 11. NEW FEATURE: Unit.level - DELETE /api/admin/units/{id} (cleanup)
# ============================================================================
print("\n[11] NEW FEATURE: Unit.level - DELETE /api/admin/units/{id} (cleanup)")
print("-" * 80)

if admin_token and test_unit_id:
    try:
        response = requests.delete(
            f"{BASE_URL}/admin/units/{test_unit_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            if data.get("ok") == True:
                log_pass("Admin delete unit - test unit deleted (ok=true)")
            else:
                log_fail("Admin delete unit - response", f"Response: {data}")
        else:
            log_fail("Admin delete unit", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin delete unit", str(e))
else:
    log_fail("Admin delete unit", "No admin token or test unit ID")

# ============================================================================
# 12. NEW FEATURE: Admin promote/demote - Create test user for promotion
# ============================================================================
print("\n[12] NEW FEATURE: Admin promote/demote - Create test user")
print("-" * 80)

# Create a new user to promote
promote_email = f"promote_{int(time.time())}@klar.app"
promote_password = "PromoteTest123"

try:
    response = requests.post(
        f"{BASE_URL}/auth/register",
        json={"email": promote_email, "password": promote_password, "name": "Promote Test"},
        timeout=10
    )
    if response.status_code == 200:
        data = response.json()
        promoted_user_id = data["user"]["id"]
        log_pass(f"Created test user for promotion (ID: {promoted_user_id})")
    else:
        log_fail("Create promotion test user", f"Status {response.status_code}")
        print_response_error(response)
except Exception as e:
    log_fail("Create promotion test user", str(e))

# ============================================================================
# 13. NEW FEATURE: Admin promote - PUT /api/admin/users/{id}/admin (promote)
# ============================================================================
print("\n[13] NEW FEATURE: Admin promote - PUT /api/admin/users/{id}/admin")
print("-" * 80)

if admin_token and promoted_user_id:
    try:
        response = requests.put(
            f"{BASE_URL}/admin/users/{promoted_user_id}/admin",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"is_admin": True},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            checks = [
                (data.get("ok") == True, "ok == true"),
                (data.get("is_admin") == True, "is_admin == true"),
            ]
            
            for check, desc in checks:
                if check:
                    log_pass(f"Admin promote user - {desc}")
                else:
                    log_fail(f"Admin promote user - {desc}", f"Response: {data}")
        else:
            log_fail("Admin promote user", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin promote user", str(e))
else:
    log_fail("Admin promote user", "No admin token or promoted user ID")

# ============================================================================
# 14. NEW FEATURE: Admin promote - GET /api/admin/users/{id} (verify)
# ============================================================================
print("\n[14] NEW FEATURE: Admin promote - GET /api/admin/users/{id} (verify)")
print("-" * 80)

if admin_token and promoted_user_id:
    try:
        response = requests.get(
            f"{BASE_URL}/admin/users/{promoted_user_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=10
        )
        if response.status_code == 200:
            user = response.json()
            if user.get("is_admin") == True:
                log_pass("Admin get user - is_admin == true (promoted)")
            else:
                log_fail("Admin get user - is_admin value", f"Expected true, got {user.get('is_admin')}")
        else:
            log_fail("Admin get user", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin get user", str(e))
else:
    log_fail("Admin get user", "No admin token or promoted user ID")

# ============================================================================
# 15. NEW FEATURE: Admin promote - Login with promoted user (should get admin role)
# ============================================================================
print("\n[15] NEW FEATURE: Admin promote - Login with promoted user")
print("-" * 80)

if promoted_user_id:
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": promote_email, "password": promote_password},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            promoted_user_token = data.get("token")
            user = data.get("user", {})
            
            if user.get("is_admin") == True:
                log_pass("Login promoted user - user.is_admin == true")
            else:
                log_fail("Login promoted user - is_admin", f"Expected true, got {user.get('is_admin')}")
            
            # Try to decode JWT to check role (optional, but let's test admin endpoint instead)
        else:
            log_fail("Login promoted user", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Login promoted user", str(e))
else:
    log_fail("Login promoted user", "No promoted user ID")

# ============================================================================
# 16. NEW FEATURE: Admin promote - GET /api/admin/stats (should work with promoted user)
# ============================================================================
print("\n[16] NEW FEATURE: Admin promote - GET /api/admin/stats (promoted user)")
print("-" * 80)

if promoted_user_token:
    try:
        response = requests.get(
            f"{BASE_URL}/admin/stats",
            headers={"Authorization": f"Bearer {promoted_user_token}"},
            timeout=10
        )
        if response.status_code == 200:
            log_pass("Admin stats with promoted user - 200 OK (has admin access)")
        else:
            log_fail("Admin stats with promoted user", f"Status {response.status_code} (should be 200)")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin stats with promoted user", str(e))
else:
    log_fail("Admin stats with promoted user", "No promoted user token")

# ============================================================================
# 17. NEW FEATURE: Admin demote - PUT /api/admin/users/{id}/admin (demote)
# ============================================================================
print("\n[17] NEW FEATURE: Admin demote - PUT /api/admin/users/{id}/admin")
print("-" * 80)

if admin_token and promoted_user_id:
    try:
        response = requests.put(
            f"{BASE_URL}/admin/users/{promoted_user_id}/admin",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"is_admin": False},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            checks = [
                (data.get("ok") == True, "ok == true"),
                (data.get("is_admin") == False, "is_admin == false"),
            ]
            
            for check, desc in checks:
                if check:
                    log_pass(f"Admin demote user - {desc}")
                else:
                    log_fail(f"Admin demote user - {desc}", f"Response: {data}")
        else:
            log_fail("Admin demote user", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin demote user", str(e))
else:
    log_fail("Admin demote user", "No admin token or promoted user ID")

# ============================================================================
# 18. NEW FEATURE: Admin demote - Login again (should get user role)
# ============================================================================
print("\n[18] NEW FEATURE: Admin demote - Login demoted user")
print("-" * 80)

if promoted_user_id:
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": promote_email, "password": promote_password},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            promoted_user_token = data.get("token")
            user = data.get("user", {})
            
            if user.get("is_admin") == False:
                log_pass("Login demoted user - user.is_admin == false")
            else:
                log_fail("Login demoted user - is_admin", f"Expected false, got {user.get('is_admin')}")
        else:
            log_fail("Login demoted user", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("Login demoted user", str(e))
else:
    log_fail("Login demoted user", "No promoted user ID")

# ============================================================================
# 19. NEW FEATURE: Admin demote - GET /api/admin/stats (should fail with 403)
# ============================================================================
print("\n[19] NEW FEATURE: Admin demote - GET /api/admin/stats (should fail)")
print("-" * 80)

if promoted_user_token:
    try:
        response = requests.get(
            f"{BASE_URL}/admin/stats",
            headers={"Authorization": f"Bearer {promoted_user_token}"},
            timeout=10
        )
        if response.status_code == 403:
            log_pass("Admin stats with demoted user - 403 Forbidden (no admin access)")
        else:
            log_fail("Admin stats with demoted user", f"Status {response.status_code} (should be 403)")
            print_response_error(response)
    except Exception as e:
        log_fail("Admin stats with demoted user", str(e))
else:
    log_fail("Admin stats with demoted user", "No promoted user token")

# ============================================================================
# 20. NEW FEATURE: AI Tutor clear history - POST /api/tutor/chat
# ============================================================================
print("\n[20] NEW FEATURE: AI Tutor clear history - POST /api/tutor/chat")
print("-" * 80)

if user_token:
    try:
        print("   Note: AI Tutor may take 30+ seconds...")
        response = requests.post(
            f"{BASE_URL}/tutor/chat",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"message": "Hallo"},
            timeout=45
        )
        if response.status_code == 200:
            data = response.json()
            if "reply" in data:
                log_pass("AI Tutor chat - returns reply")
            else:
                log_fail("AI Tutor chat - reply field", f"Response: {data}")
        else:
            log_warning("AI Tutor chat", f"Status {response.status_code} - LLM service may be unavailable")
            print_response_error(response)
    except requests.exceptions.Timeout:
        log_warning("AI Tutor chat", "Timeout - LLM service may be slow")
    except Exception as e:
        log_warning("AI Tutor chat", f"Exception: {str(e)}")
else:
    log_fail("AI Tutor chat", "No user token")

# ============================================================================
# 21. NEW FEATURE: AI Tutor clear history - GET /api/tutor/history (before clear)
# ============================================================================
print("\n[21] NEW FEATURE: AI Tutor clear history - GET /api/tutor/history (before)")
print("-" * 80)

history_count_before = 0
if user_token:
    try:
        response = requests.get(
            f"{BASE_URL}/tutor/history",
            headers={"Authorization": f"Bearer {user_token}"},
            timeout=10
        )
        if response.status_code == 200:
            history = response.json()
            history_count_before = len(history)
            if history_count_before >= 2:
                log_pass(f"AI Tutor history - has {history_count_before} messages (≥2)")
            else:
                log_warning("AI Tutor history", f"Only {history_count_before} messages (tutor chat may have failed)")
        else:
            log_fail("AI Tutor history", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("AI Tutor history", str(e))
else:
    log_fail("AI Tutor history", "No user token")

# ============================================================================
# 22. NEW FEATURE: AI Tutor clear history - DELETE /api/tutor/history
# ============================================================================
print("\n[22] NEW FEATURE: AI Tutor clear history - DELETE /api/tutor/history")
print("-" * 80)

if user_token:
    try:
        response = requests.delete(
            f"{BASE_URL}/tutor/history",
            headers={"Authorization": f"Bearer {user_token}"},
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            checks = [
                (data.get("ok") == True, "ok == true"),
                ("deleted" in data, "deleted field exists"),
            ]
            
            for check, desc in checks:
                if check:
                    log_pass(f"AI Tutor clear history - {desc}")
                else:
                    log_fail(f"AI Tutor clear history - {desc}", f"Response: {data}")
            
            # Check deleted count
            deleted = data.get("deleted", 0)
            if history_count_before > 0 and deleted >= history_count_before:
                log_pass(f"AI Tutor clear history - deleted {deleted} messages (≥{history_count_before})")
            elif history_count_before == 0:
                log_pass(f"AI Tutor clear history - deleted {deleted} messages (history was empty)")
            else:
                log_warning("AI Tutor clear history", f"Deleted {deleted} messages, expected ≥{history_count_before}")
        else:
            log_fail("AI Tutor clear history", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("AI Tutor clear history", str(e))
else:
    log_fail("AI Tutor clear history", "No user token")

# ============================================================================
# 23. NEW FEATURE: AI Tutor clear history - GET /api/tutor/history (after clear)
# ============================================================================
print("\n[23] NEW FEATURE: AI Tutor clear history - GET /api/tutor/history (after)")
print("-" * 80)

if user_token:
    try:
        response = requests.get(
            f"{BASE_URL}/tutor/history",
            headers={"Authorization": f"Bearer {user_token}"},
            timeout=10
        )
        if response.status_code == 200:
            history = response.json()
            if len(history) == 0:
                log_pass("AI Tutor history after clear - empty array []")
            else:
                log_fail("AI Tutor history after clear", f"Expected empty, got {len(history)} messages")
        else:
            log_fail("AI Tutor history after clear", f"Status {response.status_code}")
            print_response_error(response)
    except Exception as e:
        log_fail("AI Tutor history after clear", str(e))
else:
    log_fail("AI Tutor history after clear", "No user token")

# ============================================================================
# 24. REGRESSION: GET /api/badges (should still return 12)
# ============================================================================
print("\n[24] REGRESSION: GET /api/badges")
print("-" * 80)

try:
    response = requests.get(f"{BASE_URL}/badges", timeout=10)
    if response.status_code == 200:
        badges = response.json()
        if len(badges) == 12:
            log_pass("Regression - badges count is 12")
        else:
            log_fail("Regression - badges count", f"Expected 12, got {len(badges)}")
    else:
        log_fail("Regression - badges", f"Status {response.status_code}")
        print_response_error(response)
except Exception as e:
    log_fail("Regression - badges", str(e))

# ============================================================================
# 25. REGRESSION: POST /api/lesson/complete (perfect run)
# ============================================================================
print("\n[25] REGRESSION: POST /api/lesson/complete (perfect run)")
print("-" * 80)

if first_lesson_id and user_token:
    try:
        # Get lesson details first
        response = requests.get(
            f"{BASE_URL}/lesson/{first_lesson_id}",
            headers={"Authorization": f"Bearer {user_token}"},
            timeout=10
        )
        if response.status_code == 200:
            lesson = response.json()
            total = len(lesson.get("exercises", []))
            
            if total > 0:
                response = requests.post(
                    f"{BASE_URL}/lesson/complete",
                    headers={"Authorization": f"Bearer {user_token}"},
                    json={"lesson_id": first_lesson_id, "correct_count": total, "total": total},
                    timeout=10
                )
                if response.status_code == 200:
                    data = response.json()
                    checks = [
                        ("achievements" in data, "achievements field exists"),
                        ("new_badges" in data, "new_badges field exists"),
                        ("perfect" in data, "perfect field exists"),
                    ]
                    
                    for check, desc in checks:
                        if check:
                            log_pass(f"Regression - lesson complete - {desc}")
                        else:
                            log_fail(f"Regression - lesson complete - {desc}", f"Response keys: {list(data.keys())}")
                else:
                    log_fail("Regression - lesson complete", f"Status {response.status_code}")
                    print_response_error(response)
            else:
                log_fail("Regression - lesson complete", "Lesson has no exercises")
        else:
            log_fail("Regression - get lesson", f"Status {response.status_code}")
    except Exception as e:
        log_fail("Regression - lesson complete", str(e))
else:
    log_fail("Regression - lesson complete", "No lesson ID or user token")

# ============================================================================
# 26. REGRESSION: GET /api/leaderboard
# ============================================================================
print("\n[26] REGRESSION: GET /api/leaderboard")
print("-" * 80)

try:
    response = requests.get(f"{BASE_URL}/leaderboard", timeout=10)
    if response.status_code == 200:
        leaderboard = response.json()
        if isinstance(leaderboard, list):
            log_pass(f"Regression - leaderboard returns array ({len(leaderboard)} users)")
        else:
            log_fail("Regression - leaderboard", f"Expected array, got {type(leaderboard)}")
    else:
        log_fail("Regression - leaderboard", f"Status {response.status_code}")
        print_response_error(response)
except Exception as e:
    log_fail("Regression - leaderboard", str(e))

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "=" * 80)
print("TEST SUMMARY")
print("=" * 80)

print(f"\n✅ PASSED: {len(test_results['passed'])} tests")
if test_results['passed']:
    for test in test_results['passed'][:10]:
        print(f"   - {test}")
    if len(test_results['passed']) > 10:
        print(f"   ... and {len(test_results['passed']) - 10} more")

print(f"\n❌ FAILED: {len(test_results['failed'])} tests")
if test_results['failed']:
    for item in test_results['failed']:
        print(f"   - {item['test']}")
        print(f"     Reason: {item['reason']}")

print(f"\n⚠️  WARNINGS: {len(test_results['warnings'])} tests")
if test_results['warnings']:
    for item in test_results['warnings']:
        print(f"   - {item['test']}")
        print(f"     Reason: {item['reason']}")

print("\n" + "=" * 80)
print(f"Test completed at: {datetime.now().isoformat()}")
print("=" * 80)

# Exit with appropriate code
if len(test_results['failed']) > 0:
    exit(1)
else:
    exit(0)
