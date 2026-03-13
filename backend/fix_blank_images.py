"""Fix blank/broken product images"""
from app.database import SessionLocal
from app.models import Product

db = SessionLocal()

# Updated image URLs for products with blank images
fixes = {
    "Garlic Bread": "https://images.unsplash.com/photo-1619985652803-b1a66c7b2c13?auto=format&fit=crop&w=500&q=80",
    "Spring Rolls": "https://images.unsplash.com/photo-1610639854336-f5d500b87c77?auto=format&fit=crop&w=500&q=80",
    "Bagel": "https://images.unsplash.com/photo-1551106652-a5bcf4b29ab6?auto=format&fit=crop&w=500&q=80",
    "Chicken Wrap": "https://images.unsplash.com/photo-1626082925445-bdeaec00e551?auto=format&fit=crop&w=500&q=80",
}

print("Fixing blank product images...\n")

for product_name, new_url in fixes.items():
    product = db.query(Product).filter(Product.name == product_name).first()
    if product:
        old_url = product.image_url
        product.image_url = new_url
        print(f"✓ Fixed '{product_name}'")
        print(f"  Old: {old_url[:60]}...")
        print(f"  New: {new_url[:60]}...\n")
    else:
        print(f"⚠ Product '{product_name}' not found\n")

db.commit()
print("✅ All images fixed!")
db.close()
