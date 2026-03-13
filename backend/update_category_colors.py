
"""
Update category colors to be consistent and vibrant across the app
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

# Color Mapping
CATEGORY_COLORS = {
    'Beverages': 'bg-cyan-500', 
    'Food': 'bg-orange-500',
    'Desserts': 'bg-pink-500',
    'Snacks': 'bg-yellow-500',
    'Smoothies': 'bg-green-500',
    'Bakery': 'bg-amber-400',
    'Wraps': 'bg-lime-500',
    'Specials': 'bg-red-500'
}

try:
    print("=" * 60)
    print("Updating Category Colors")
    print("=" * 60)
    
    categories = db.query(models.Category).all()
    
    for cat in categories:
        if cat.name in CATEGORY_COLORS:
            cat.color = CATEGORY_COLORS[cat.name]
            print(f"✅ {cat.name} -> {cat.color}")
    
    db.commit()
    print("\n✅ Colors Updated Successfully!")
    
except Exception as e:
    print(f"\n❌ Error: {e}")
    db.rollback()
finally:
    db.close()
