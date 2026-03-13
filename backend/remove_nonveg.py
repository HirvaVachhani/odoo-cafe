"""Remove non-vegetarian products from the database"""
from app.database import SessionLocal
from app.models import Product

db = SessionLocal()

# List of non-vegetarian products to remove
non_veg_products = [
    "Chicken Burger",
    "Chicken Wings",
    "Chicken Wrap",
    "Chef Special Steak",
    "Lobster Bisque"
]

print("="*60)
print("REMOVING NON-VEGETARIAN PRODUCTS")
print("="*60)

removed_count = 0
not_found = []

for product_name in non_veg_products:
    product = db.query(Product).filter(Product.name == product_name).first()
    if product:
        db.delete(product)
        removed_count += 1
        print(f"✓ Removed: {product_name}")
    else:
        not_found.append(product_name)
        print(f"⚠ Not found: {product_name}")

db.commit()

print("\n" + "="*60)
print(f"✅ Successfully removed {removed_count} non-veg products")
if not_found:
    print(f"⚠ Products not found: {', '.join(not_found)}")

# Show remaining products
remaining = db.query(Product).count()
print(f"\n📊 Total products remaining: {remaining}")
print("="*60)

db.close()
