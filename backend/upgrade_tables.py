from app.database import engine
from sqlalchemy import text

def upgrade():
    print("Migrating Tables...")
    try:
        with engine.connect() as conn:
            # Check/Add is_booked
            try:
                conn.execute(text("ALTER TABLE tables ADD COLUMN is_booked BOOLEAN DEFAULT 0"))
                print("✅ Added is_booked column")
            except Exception as e:
                print(f"⚠️ is_booked might already exist: {e}")

            # Check/Add image_url
            try:
                conn.execute(text("ALTER TABLE tables ADD COLUMN image_url VARCHAR"))
                print("✅ Added image_url column")
            except Exception as e:
                print(f"⚠️ image_url might already exist: {e}")
            
            conn.commit()
    except Exception as e:
        print(f"Migration Error: {e}")

if __name__ == "__main__":
    upgrade()
