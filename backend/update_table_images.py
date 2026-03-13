"""Update all tables to have the default image"""
from app.database import SessionLocal
from app.models import Table

db = SessionLocal()

# Update all tables to have the new image
tables = db.query(Table).all()
image_url = "http://localhost:5173/assets/table-default.jpg"

for table in tables:
    table.image_url = image_url
    print(f"Updated Table {table.table_number} with image")

db.commit()
print(f"\nSuccessfully updated {len(tables)} tables with images!")
db.close()
