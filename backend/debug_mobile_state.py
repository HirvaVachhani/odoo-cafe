
import sys
import os
import uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

print("--- Checking Mobile Config ---")
config = db.query(models.MobileConfig).first()
if config:
    print(f"Config Found: ID={config.id}, Enabled={config.self_ordering_enabled}, Mode={config.mode}")
else:
    print("❌ No MobileConfig found! (This is likely the issue)")
    # Create one if missing implementation logic should be here, but just reporting for now
    
print("\n--- Checking Tables & Tokens ---")
tables = db.query(models.Table).all()
print(f"Found {len(tables)} tables.")
missing_tokens = 0
for t in tables:
    token_status = f"✅ {t.token}" if t.token else "❌ NULL"
    print(f"Table {t.table_number} (ID: {t.id}): {token_status}")
    if not t.token:
        missing_tokens += 1
        # Auto-fix: Generate token
        t.token = uuid.uuid4().hex
        db.add(t)

if missing_tokens > 0:
    print(f"\n⚠️ Automatically generating tokens for {missing_tokens} tables...")
    db.commit()
    print("✅ Tokens generated.")
else:
    print("All tables have tokens.")

# Also check for POSSession required for ordering
print("\n--- Checking Active POS Session ---")
session = db.query(models.POSSession).filter(models.POSSession.state == 'opened').first()
if session:
    print(f"Active Session Found: ID={session.id}, User={session.user_id}")
else:
    print("❌ No ACTIVE POS Session found. Mobile orders will fail.")

db.close()
