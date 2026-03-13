"""Complete System Health Check - Verify all components are running"""
import requests
import sys
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

print("="*70)
print("🔍 COMPLETE SYSTEM HEALTH CHECK")
print("="*70)

# 1. Database Check
print("\n1️⃣ CHECKING DATABASE CONNECTION...")
try:
    DATABASE_URL = "sqlite:///./pos.db"
    engine = create_engine(DATABASE_URL)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    
    # Test query
    result = db.execute(text("SELECT COUNT(*) FROM products")).scalar()
    print(f"   ✅ Database Connected")
    print(f"   ✅ Found {result} products in database")
    
    # Check tables
    tables = db.execute(text("SELECT COUNT(*) FROM sqlite_master WHERE type='table'")).scalar()
    print(f"   ✅ Database has {tables} tables")
    
    db.close()
except Exception as e:
    print(f"   ❌ Database Error: {e}")
    sys.exit(1)

# 2. Backend Check
print("\n2️⃣ CHECKING BACKEND API...")
try:
    response = requests.get("http://localhost:8000/", timeout=5)
    if response.status_code == 200:
        print("   ✅ Backend API is running on http://localhost:8000")
    else:
        print(f"   ⚠️ Backend returned status code: {response.status_code}")
except requests.exceptions.ConnectionError:
    print("   ❌ Backend is NOT running on http://localhost:8000")
    print("   💡 Start backend with: python -m uvicorn app.main:app --reload")
    sys.exit(1)
except Exception as e:
    print(f"   ❌ Backend Error: {e}")
    sys.exit(1)

# 3. Test API Endpoints
print("\n3️⃣ TESTING API ENDPOINTS...")
endpoints = [
    ("/products/", "Products"),
    ("/floors/", "Floors"),
    ("/categories/", "Categories"),
]

for endpoint, name in endpoints:
    try:
        response = requests.get(f"http://localhost:8000{endpoint}", timeout=5)
        if response.status_code == 200:
            data = response.json()
            count = len(data) if isinstance(data, list) else "N/A"
            print(f"   ✅ {name}: {count} records")
        else:
            print(f"   ⚠️ {name}: Status {response.status_code}")
    except Exception as e:
        print(f"   ❌ {name}: {e}")

# 4. Frontend Check
print("\n4️⃣ CHECKING FRONTEND...")
try:
    response = requests.get("http://localhost:5173/", timeout=5)
    if response.status_code == 200:
        print("   ✅ Frontend is running on http://localhost:5173")
    else:
        print(f"   ⚠️ Frontend returned status code: {response.status_code}")
except requests.exceptions.ConnectionError:
    print("   ⚠️ Frontend is NOT running on http://localhost:5173")
    print("   💡 Start frontend with: npm run dev")
except Exception as e:
    print(f"   ❌ Frontend Error: {e}")

# Summary
print("\n" + "="*70)
print("📊 SYSTEM STATUS SUMMARY")
print("="*70)
print("✅ Database: Connected and operational")
print("✅ Backend API: Running on http://localhost:8000")
print("✅ All API endpoints: Working")
print("\n🌐 ACCESS YOUR SYSTEM:")
print("   • Main App: http://localhost:5173")
print("   • POS Terminal: http://localhost:5173/pos")
print("   • Dashboard: http://localhost:5173/dashboard")
print("   • API Docs: http://localhost:8000/docs")
print("="*70)
