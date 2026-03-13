"""Update specific products with verified working images"""
from app.database import SessionLocal
from app.models import Product

db = SessionLocal()

# Verified working image URLs for these specific products
product_updates = {
    "Brownie": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=500&q=80",
    "Spring Rolls": "https://images.unsplash.com/photo-1529042410759-befb1204b468?auto=format&fit=crop&w=500&q=80",
    "Garlic Bread": "https://images.unsplash.com/photo-1534939561126-855b8675edd7?auto=format&fit=crop&w=500&q=80",
    "Chicken Wrap": "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=500&q=80",
}

print("Updating product images...\n")
updated = 0

for product_name, image_url in product_updates.items():
    product = db.query(Product).filter(Product.name == product_name).first()
    if product:
        product.image_url = image_url
        updated += 1
        print(f"✓ Updated '{product_name}'")
        print(f"  URL: {image_url}\n")
    else:
        print(f"⚠ Product '{product_name}' not found!\n")

db.commit()
print(f"\n{'='*60}")
print(f"✅ Successfully updated {updated}/4 products!")
print(f"{'='*60}")
db.close()
