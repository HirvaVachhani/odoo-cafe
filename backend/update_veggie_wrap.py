
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

try:
    # Find Veggie Wrap
    product = db.query(models.Product).filter(models.Product.name.ilike('%Veggie Wrap%')).first()
    
    if product:
        print(f"Found Product: {product.name} (ID: {product.id})")
        print(f"Old Image: {product.image_url}")
        
        # New high-quality Veggie Wrap image
        new_image = "https://images.unsplash.com/photo-1540914124281-34258794138d?auto=format&fit=crop&w=800&q=80"
        
        product.image_url = new_image
        db.commit()
        
        print(f"✅ Updated Image to: {new_image}")
    else:
        print("❌ Product 'Veggie Wrap' not found!")

except Exception as e:
    print(f"Error: {e}")
    db.rollback()
finally:
    db.close()
