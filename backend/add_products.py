"""
Add sample products to the database
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

try:
    print("=" * 60)
    print("Adding Sample Products")
    print("=" * 60)
    
    # Sample products with categories
    products_data = [
        # Beverages
        {"name": "Espresso", "price": 60.0, "category": "Beverages", "description": "Strong Italian coffee", "tax_rate": 5.0},
        {"name": "Cappuccino", "price": 80.0, "category": "Beverages", "description": "Coffee with steamed milk", "tax_rate": 5.0},
        {"name": "Latte", "price": 90.0, "category": "Beverages", "description": "Smooth coffee with milk", "tax_rate": 5.0},
        {"name": "Americano", "price": 70.0, "category": "Beverages", "description": "Espresso with hot water", "tax_rate": 5.0},
        {"name": "Cold Coffee", "price": 100.0, "category": "Beverages", "description": "Iced coffee with milk", "tax_rate": 5.0},
        {"name": "Green Tea", "price": 40.0, "category": "Beverages", "description": "Organic green tea", "tax_rate": 5.0},
        {"name": "Masala Chai", "price": 50.0, "category": "Beverages", "description": "Spiced Indian tea", "tax_rate": 5.0},
        {"name": "Fresh Juice", "price": 80.0, "category": "Beverages", "description": "Seasonal fruit juice", "tax_rate": 5.0},
        
        # Food
        {"name": "Club Sandwich", "price": 150.0, "category": "Food", "description": "Triple-decker sandwich", "tax_rate": 5.0},
        {"name": "Margherita Pizza", "price": 250.0, "category": "Food", "description": "Classic cheese pizza", "tax_rate": 5.0},
        {"name": "Pasta Alfredo", "price": 200.0, "category": "Food", "description": "Creamy pasta", "tax_rate": 5.0},
        {"name": "Chicken Burger", "price": 180.0, "category": "Food", "description": "Grilled chicken burger with fries", "tax_rate": 5.0},
        {"name": "Veg Burger", "price": 140.0, "category": "Food", "description": "Veggie patty burger", "tax_rate": 5.0},
        {"name": "Caesar Salad", "price": 160.0, "category": "Food", "description": "Fresh salad with dressing", "tax_rate": 5.0},
        {"name": "Panini", "price": 130.0, "category": "Food", "description": "Grilled Italian sandwich", "tax_rate": 5.0},
        
        # Desserts
        {"name": "Chocolate Cake", "price": 120.0, "category": "Desserts", "description": "Rich chocolate cake", "tax_rate": 5.0},
        {"name": "Cheesecake", "price": 140.0, "category": "Desserts", "description": "Creamy cheesecake", "tax_rate": 5.0},
        {"name": "Ice Cream", "price": 70.0, "category": "Desserts", "description": "Assorted flavors", "tax_rate": 5.0},
        {"name": "Brownie", "price": 90.0, "category": "Desserts", "description": "Chocolate brownie", "tax_rate": 5.0},
        {"name": "Tiramisu", "price": 150.0, "category": "Desserts", "description": "Italian coffee dessert", "tax_rate": 5.0},
        
        # Snacks
        {"name": "French Fries", "price": 80.0, "category": "Snacks", "description": "Crispy fries", "tax_rate": 5.0},
        {"name": "Garlic Bread", "price": 90.0, "category": "Snacks", "description": "Toasted garlic bread", "tax_rate": 5.0},
        {"name": "Nachos", "price": 110.0, "category": "Snacks", "description": "Nachos with cheese dip", "tax_rate": 5.0},
        {"name": "Spring Rolls", "price": 100.0, "category": "Snacks", "description": "Vegetable spring rolls", "tax_rate": 5.0},
        {"name": "Chicken Wings", "price": 180.0, "category": "Snacks", "description": "Spicy chicken wings", "tax_rate": 5.0},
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
    print(f"✅ Successfully added {added_count} products!")
    print("=" * 60)
    
    # Show summary
    total_products = db.query(models.Product).count()
    print(f"\n📊 Total products in database: {total_products}")
    
    # Group by category
    categories = db.query(models.Product.category).distinct().all()
    for (cat,) in categories:
        count = db.query(models.Product).filter(models.Product.category == cat).count()
        print(f"  - {cat}: {count} items")
    
except Exception as e:
    print(f"\n❌ Error: {e}")
    import traceback
    traceback.print_exc()
    db.rollback()
finally:
    db.close()
