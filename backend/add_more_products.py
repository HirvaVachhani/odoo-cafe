
"""
Add MORE products and categories to the database
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

try:
    print("=" * 60)
    print("Adding MORE Sample Products")
    print("=" * 60)
    
    # New products with new categories
    products_data = [
        # Smoothies (New Category)
        {"name": "Mango Tango", "price": 120.0, "category": "Smoothies", "description": "Fresh mango smoothie", "tax_rate": 5.0},
        {"name": "Berry Blast", "price": 140.0, "category": "Smoothies", "description": "Mixed berries", "tax_rate": 5.0},
        {"name": "Green Detox", "price": 130.0, "category": "Smoothies", "description": "Spinach, apple, and cucumber", "tax_rate": 5.0},
        
        # Bakery (New Category)
        {"name": "Croissant", "price": 80.0, "category": "Bakery", "description": "Buttery french croissant", "tax_rate": 5.0},
        {"name": "Muffin", "price": 60.0, "category": "Bakery", "description": "Blueberry muffin", "tax_rate": 5.0},
        {"name": "Bagel", "price": 70.0, "category": "Bakery", "description": "Toasted bagel with cream cheese", "tax_rate": 5.0},
        
        # Wraps (New Category)
        {"name": "Veggie Wrap", "price": 110.0, "category": "Wraps", "description": "Grilled vegetables in tortilla", "tax_rate": 5.0},
        {"name": "Chicken Wrap", "price": 150.0, "category": "Wraps", "description": "Grilled chicken with mayo", "tax_rate": 5.0},
        
        # Specials (New Category)
        {"name": "Chef Special Steak", "price": 450.0, "category": "Specials", "description": "Premium steak", "tax_rate": 18.0},
        {"name": "Lobster Bisque", "price": 350.0, "category": "Specials", "description": "Creamy soup", "tax_rate": 18.0},
    ]
    
    added_count = 0
    for prod_data in products_data:
        # Check if product already exists
        existing = db.query(models.Product).filter(models.Product.name == prod_data["name"]).first()
        if not existing:
            product = models.Product(
                name=prod_data["name"],
                price=prod_data["price"],
                category=prod_data["category"],
                description=prod_data.get("description", ""),
                tax_rate=prod_data.get("tax_rate", 5.0),
                is_available=True
            )
            db.add(product)
            added_count += 1
            print(f"✅ Added: {prod_data['name']} - ₹{prod_data['price']} ({prod_data['category']})")
        else:
            print(f"⏭️  Exists: {prod_data['name']}")
    
    db.commit()
    
    print("\n" + "=" * 60)
    print(f"✅ Successfully added {added_count} NEW products!")
    print("=" * 60)
    
except Exception as e:
    print(f"\n❌ Error: {e}")
    db.rollback()
finally:
    db.close()
