
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

targets = ["Ice Cream Sundae", "Tiramisu"]

try:
    print("=" * 60)
    print("🗑️  REMOVING PRODUCTS")
    print("=" * 60)
    
    deleted_count = 0
    
    # Get products
    products = db.query(models.Product).filter(models.Product.name.in_(targets)).all()
    
    if products:
        for product in products:
            print(f"❌ Deleting: {product.name} (ID: {product.id})")
            db.delete(product)
            deleted_count += 1
        
        db.commit()
        print("-" * 60)
        print(f"✅ Successfully removed {deleted_count} products.")
    else:
        print("No matching products found to delete.")
    
    print("=" * 60)

except Exception as e:
    print(f"Error: {e}")
    db.rollback()
finally:
    db.close()
