
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

try:
    product = db.query(models.Product).filter(models.Product.name.ilike('%Garlic Bread%')).first()
    
    if product:
        print(f"Found Product: {product.name} (ID: {product.id})")
        
        # New high-quality Garlic Bread image
        new_image = "https://images.unsplash.com/photo-1573140247632-f84660f67627?auto=format&fit=crop&w=800&q=80"
        
        product.image_url = new_image
        db.commit()
        
        print(f"✅ Updated Image to: {new_image}")
    else:
        print("❌ Product 'Garlic Bread' not found!")

except Exception as e:
    print(f"Error: {e}")
    db.rollback()
finally:
    db.close()
