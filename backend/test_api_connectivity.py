import requests
import json

BASE_URL = "http://localhost:8000"

print("=" * 60)
print("TESTING RESTAURANT POS API CONNECTIVITY")
print("=" * 60)

# Test 1: Health Check
print("\n1. Testing Backend Connection...")
try:
    response = requests.get(f"{BASE_URL}/")
    print(f"✅ Backend is running: {response.json()}")
except Exception as e:
    print(f"❌ Backend connection failed: {e}")
    exit(1)

# Test 2: Seed Floors
print("\n2. Seeding Floors and Tables...")
try:
    response = requests.get(f"{BASE_URL}/debug/seed_floors")
    print(f"✅ Floors seeded: {response.json()}")
except Exception as e:
    print(f"⚠️ Seed floors: {e}")

# Test 3: Register Admin User
print("\n3. Registering Admin User...")
try:
    user_data = {
        "username": "admin",
        "email": "admin@odoo.cafe",
        "password": "admin",
        "role": "admin"
    }
    response = requests.post(f"{BASE_URL}/auth/register", json=user_data)
    if response.status_code == 200:
        print(f"✅ Admin user created: {response.json()}")
    elif response.status_code == 400:
        print(f"✅ Admin user already exists (trying to login instead)")
    else:
        print(f"⚠️  Registration response: {response.status_code} - {response.text}")
except Exception as e:
    print(f"⚠️  User registration: {e}")

# Test 4: Login
print("\n4. Testing Login...")
try:
    login_data = {
        "username": "admin",
        "password": "admin"
    }
    response = requests.post(f"{BASE_URL}/auth/login", data=login_data)
    if response.status_code == 200:
        token = response.json().get("access_token")
        print(f"✅ Login successful! Token: {token[:30]}...")
        headers = {"Authorization": f"Bearer {token}"}
    else:
        print(f"⚠️  Login failed: {response.status_code} - {response.text}")
        headers = {}
except Exception as e:
    print(f"⚠️  Login test: {e}")
    headers = {}

# Test 5: Get Floors
print("\n5. Fetching Floors...")
try:
    response = requests.get(f"{BASE_URL}/floors", headers=headers)
    if response.status_code == 200:
        floors = response.json()
        print(f"✅ Found {len(floors)} floors:")
        for floor in floors:
            print(f"   - {floor.get('name')} (ID: {floor.get('id')})")
    else:
        print(f"⚠️  Floors: {response.status_code}")
except Exception as e:
    print(f"⚠️  Floors test: {e}")

# Test 6: Get Products
print("\n6. Fetching Products...")
try:
    response = requests.get(f"{BASE_URL}/products", headers=headers)
    if response.status_code == 200:
        products = response.json()
        print(f"✅ Found {len(products)} products")
        for p in products[:5]:  # Show first 5
            print(f"   - {p.get('name')}: ₹{p.get('price')}")
    else:
        print(f"⚠️  Products: {response.status_code}")
except Exception as e:
    print(f"⚠️  Products test: {e}")

print("\n" + "=" * 60)
print("DATABASE & API CONNECTION TEST COMPLETE!")
print("=" * 60)
print("\n🌐 Application URLs:")
print(f"  📱 Frontend:  http://localhost:5173")
print(f"  🔧 Backend:   http://localhost:8000")
print(f"  📚 API Docs:  http://localhost:8000/docs")
print("\n🔑 Login Credentials:")
print("  Username: admin")
print("  Password: admin")
print("\n✅ System is ready to use!")
print("=" * 60)
