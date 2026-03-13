from app.database import SessionLocal
from app import models

db = SessionLocal()

tables = db.query(models.Table).all()

IMG_2 = "https://images.unsplash.com/photo-1519659528534-7fd733a832a0?auto=format&fit=crop&w=500"
IMG_4 = "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=500"
IMG_DEFAULT = "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=500"

print(f"Found {len(tables)} tables.")

for table in tables:
    # Always update or only if missing? User said "add images automatically". 
    # I'll force update to ensure they look good.
    print(f"Updating Table {table.table_number}")
    if table.seats <= 2:
        table.image_url = IMG_2
    elif table.seats <= 4:
        table.image_url = IMG_4
    else:
        table.image_url = IMG_DEFAULT

db.commit()
print("✅ Tables updated with images.")
