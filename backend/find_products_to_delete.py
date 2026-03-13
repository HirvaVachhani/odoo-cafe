
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

search_terms = ["Brownie", "Cappuccino", "Berry Blast", "Bagel", "Chicken Wrap"]
print(f"Searching for products matching: {search_terms}")

products_to_delete = []

try:
    all_products = db.query(models.Product).all()
    
    for term in search_terms:
        found = False
        for product in all_products:
            if term.lower() in product.name.lower():
                print(f"FOUND: ID {product.id} - {product.name} ({product.category})")
                products_to_delete.append(product.id)
                found = True
        if not found:
            print(f"NOT FOUND: {term}")

    print(f"\nTotal products found for deletion: {len(products_to_delete)}")
    
except Exception as e:
    print(f"Error: {e}")
finally:
    db.close()
