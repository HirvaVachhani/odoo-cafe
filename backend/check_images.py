"""Check current product images in database"""
from app.database import SessionLocal
from app.models import Product

db = SessionLocal()
products = db.query(Product).all()

print("Current Products and Their Images:")
print("=" * 80)
for p in products:
    print(f"{p.name:30} | {p.image_url}")

db.close()
