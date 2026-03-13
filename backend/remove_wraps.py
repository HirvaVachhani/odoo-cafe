
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

try:
    print("=" * 60)
    print("🗑️  REMOVING WRAPS CATEGORY AND PRODUCTS")
    print("=" * 60)
    
    # 1. Find products in 'Wraps' category or with 'Wrap' in name
    # We want to be thorough but careful. The user said "remove wraps option".
    
    # Delete Products first
    products = db.query(models.Product).filter(
        (models.Product.category.ilike('%Wrap%')) | 
        (models.Product.name.ilike('%Wrap%'))
    ).all()
    
    if products:
        print(f"Found {len(products)} products to delete:")
        for p in products:
            print(f"  - Deleting Product: {p.name} (Category: {p.category})")
            db.delete(p)
    else:
        print("No products found matching 'Wrap'.")
        
    # 2. Find and Delete Category
    categories = db.query(models.Category).filter(models.Category.name.ilike('%Wrap%')).all()
    
    if categories:
        print(f"Found {len(categories)} categories to delete:")
        for c in categories:
            print(f"  - Deleting Category: {c.name}")
            db.delete(c)
    else:
        print("No categories found matching 'Wrap'.")
            
    db.commit()
    print("-" * 60)
    print("✅ Successfully removed Wraps option.")
    print("=" * 60)

except Exception as e:
    print(f"Error: {e}")
    db.rollback()
finally:
    db.close()
