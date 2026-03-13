"""
Check products in database
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

try:
    products = db.query(models.Product).all()
    print(f"\nTotal products in database: {len(products)}\n")
    
    for product in products:
        print(f"{product.id:3d}. {product.name:30s} - ₹{product.price:6.2f} ({product.category or 'NO CATEGORY':15s}) - Image: {product.image_url or 'NO IMAGE'}")
    
except Exception as e:
    print(f"Error: {e}")
finally:
    db.close()
