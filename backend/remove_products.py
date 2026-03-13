
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

# List of exact names or partials the user wants removed
targets = ["Brownie", "Cappuccino", "Berry Blast", "Bagel", "Chicken Wrap"]

try:
    print("=" * 60)
    print("🗑️  REMOVING PRODUCTS")
    print("=" * 60)
    
    deleted_count = 0
    
    # Get all products first to avoid issues iterating while deleting
    all_products = db.query(models.Product).all()
    
    for product in all_products:
        should_delete = False
        for target in targets:
            # Check for close matches (case-insensitive substring)
            if target.lower() in product.name.lower():
                should_delete = True
                break
        
        if should_delete:
            print(f"❌ Deleting: {product.name} (ID: {product.id})")
            db.delete(product)
            deleted_count += 1
            
    db.commit()
    print("-" * 60)
    print(f"✅ Successfully removed {deleted_count} products.")
    print("=" * 60)

except Exception as e:
    print(f"Error: {e}")
    db.rollback()
finally:
    db.close()
