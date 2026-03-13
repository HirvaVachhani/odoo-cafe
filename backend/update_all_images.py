"""
Update ALL product images with fresh, high-quality food photos from Unsplash
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

db = SessionLocal()

# Comprehensive mapping of products to Unsplash image URLs
# Using specific photo IDs for consistent, high-quality food photography
PRODUCT_IMAGE_MAP = {
    # Beverages - Coffee
    "espresso": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
    "cappuccino": "https://images.unsplash.com/photo-1572286258217-aac196ce8d1c?auto=format&fit=crop&w=800&q=80",
    "latte": "https://images.unsplash.com/photo-1561882468-9110e03e0f78?auto=format&fit=crop&w=800&q=80",
    "americano": "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80",
    "cold coffee": "https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?auto=format&fit=crop&w=800&q=80",
    "iced coffee": "https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?auto=format&fit=crop&w=800&q=80",
    
    # Tea & Other Beverages
    "green tea": "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=800&q=80",
    "masala chai": "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=800&q=80",
    "chai": "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=800&q=80",
    "tea": "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80",
    "juice": "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=800&q=80",
    "fresh juice": "https://images.unsplash.com/photo-1622597467836-f3285f2131b8?auto=format&fit=crop&w=800&q=80",
    
    # Smoothies
    "smoothie": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=800&q=80",
    "mango": "https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?auto=format&fit=crop&w=800&q=80",
    "berry": "https://images.unsplash.com/photo-1553530979-7ee52a2670c6?auto=format&fit=crop&w=800&q=80",
    
    # Pizza
    "pizza": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80",
    "margherita": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
    "pepperoni": "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80",
    
    # Burgers
    "burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
    "cheese burger": "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80",
    
    # Pasta
    "pasta": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80",
    "carbonara": "https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=800&q=80",
    "alfredo": "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=800&q=80",
    "spaghetti": "https://images.unsplash.com/photo-1598866594230-a7c12756260f?auto=format&fit=crop&w=800&q=80",
    
    # Sandwiches
    "sandwich": "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
    "club": "https://images.unsplash.com/photo-1619894991972-7c0c8d0950be?auto=format&fit=crop&w=800&q=80",
    "panini": "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=800&q=80",
    "grilled chicken": "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=800&q=80",
    
    # Wraps
    "wrap": "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80",
    "chicken wrap": "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80",
    "veggie wrap": "https://images.unsplash.com/photo-1620964111219-0fe0cbbf0f86?auto=format&fit=crop&w=800&q=80",
    
    # Salads
    "salad": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
    "caesar": "https://images.unsplash.com/photo-1546793665-c74683f339c1?auto=format&fit=crop&w=800&q=80",
    "garden": "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=800&q=80",
    
    # Fries & Sides
    "fries": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80",
    "french fries": "https://images.unsplash.com/photo-1585238342024-78d387f4a707?auto=format&fit=crop&w=800&q=80",
    "cheese fries": "https://images.unsplash.com/photo-1630431341973-02e1f78e2bfd?auto=format&fit=crop&w=800&q=80",
    
    # Snacks
    "nachos": "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=800&q=80",
    "nuggets": "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80",
    
    # Desserts
    "cake": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80",
    "chocolate cake": "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=800&q=80",
    "lava cake": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80",
    "cheesecake": "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80",
    "brownie": "https://images.unsplash.com/photo-1607920591413-4ec007814c59?auto=format&fit=crop&w=800&q=80",
    "ice cream": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
    "tiramisu": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80",
    
    # Bakery
    "croissant": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
    "donut": "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=800&q=80",
    "muffin": "https://images.unsplash.com/photo-1607958996333-41aef7caefaa?auto=format&fit=crop&w=800&q=80",
    "bagel": "https://images.unsplash.com/photo-1551106652-a5bcf4b29ab6?auto=format&fit=crop&w=800&q=80",
    "pastry": "https://images.unsplash.com/photo-1587241321921-91a834d82ccb?auto=format&fit=crop&w=800&q=80",
    
    # Specials
    "steak": "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=800&q=80",
    "lobster": "https://images.unsplash.com/photo-1625943553852-781c6dd46faa?auto=format&fit=crop&w=800&q=80",
}

def get_best_image_url(product_name):
    """Find the best matching image URL for a product"""
    name_lower = product_name.lower().strip()
    
    # Try exact match first
    if name_lower in PRODUCT_IMAGE_MAP:
        return PRODUCT_IMAGE_MAP[name_lower]
    
    # Try partial match
    for key, url in PRODUCT_IMAGE_MAP.items():
        if key in name_lower or name_lower in key:
            return url
    
    # Default food image
    return "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80"

def main():
    try:
        print("=" * 70)
        print("🔄 UPDATING ALL PRODUCT IMAGES")
        print("=" * 70)
        print()
        
        # Get all products
        products = db.query(models.Product).all()
        print(f"Found {len(products)} products to update\n")
        
        updated_count = 0
        for product in products:
            old_url = product.image_url
            new_url = get_best_image_url(product.name)
            
            if old_url != new_url:
                product.image_url = new_url
                updated_count += 1
                print(f"✅ {product.name:30s} → Updated")
            else:
                print(f"⏭️  {product.name:30s} → Already up-to-date")
        
        db.commit()
        
        print()
        print("=" * 70)
        print(f"✅ SUCCESS! Updated {updated_count} out of {len(products)} products")
        print("=" * 70)
        print()
        print("🎨 All products now have fresh, professional food photos!")
        print("   Images are sourced from Unsplash for high quality")
        print()
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
