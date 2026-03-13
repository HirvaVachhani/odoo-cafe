"""Complete product image update - ALL 35 products with unique images"""
from app.database import SessionLocal
from app.models import Product

db = SessionLocal()

# COMPLETE mapping for ALL 35 products
product_images = {
    # Beverages (1-8)
    "Espresso": "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=500&q=80",
    "Cappuccino": "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=500&q=80",
    "Latte": "https://images.unsplash.com/photo-1561882468-9110e03e0f78?auto=format&fit=crop&w=500&q=80",
    "Americano": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=500&q=80",
    "Cold Coffee": "https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?auto=format&fit=crop&w=500&q=80",
    "Green Tea": "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=500&q=80",
    "Masala Chai": "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=500&q=80",
    "Fresh Juice": "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=500&q=80",
    
    # Food (9-15)
    "Club Sandwich": "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500&q=80",
    "Margherita Pizza": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=500&q=80",
    "Pasta Alfredo": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=500&q=80",
    "Chicken Burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80",
    "Veg Burger": "https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=500&q=80",
    "Caesar Salad": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80",
    "Panini": "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=500&q=80",
    
    # Desserts (16-20)
    "Chocolate Cake": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80",
    "Cheesecake": "https://images.unsplash.com/photo-1524351199678-941a58a3df50?auto=format&fit=crop&w=500&q=80",
    "Ice Cream": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=500&q=80",
    "Brownie": "https://images.unsplash.com/photo-1607920591413-4ec007814c59?auto=format&fit=crop&w=500&q=80",
    "Tiramisu": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=500&q=80",
    
    # Snacks (21-25)
    "French Fries": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=500&q=80",
    "Garlic Bread": "https://images.unsplash.com/photo-1573140401552-388e68f9f69a?auto=format&fit=crop&w=500&q=80",
    "Nachos": "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=500&q=80",
    "Spring Rolls": "https://images.unsplash.com/photo-1625395005224-0fce68430dae?auto=format&fit=crop&w=500&q=80",
    "Chicken Wings": "https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=500&q=80",
    
    # Smoothies (26-28)
    "Mango Tango": "https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?auto=format&fit=crop&w=500&q=80",
    "Berry Blast": "https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=500&q=80",
    "Green Detox": "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=500&q=80",
    
    # Bakery (29-31)
    "Croissant": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=500&q=80",
    "Muffin": "https://images.unsplash.com/photo-1607958996333-41aef7caefaa?auto=format&fit=crop&w=500&q=80",
    "Bagel": "https://images.unsplash.com/photo-1565020538268-526dba8cd2fd?auto=format&fit=crop&w=500&q=80",
    
    # Wraps (32-33)
    "Veggie Wrap": "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=500&q=80",
    "Chicken Wrap": "https://images.unsplash.com/photo-1599006933450-61f8e5ddc932?auto=format&fit=crop&w=500&q=80",
    
    # Specials (34-35)
    "Chef Special Steak": "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=500&q=80",
    "Lobster Bisque": "https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=500&q=80",
}

# Update each product
products = db.query(Product).all()
print(f"Found {len(products)} products in database\n")

updated = 0
missing = []

for product in products:
    if product.name in product_images:
        old_url = product.image_url
        new_url = product_images[product.name]
        product.image_url = new_url
        updated += 1
        if old_url != new_url:
            print(f"✓ Updated '{product.name}'")
        else:
            print(f"  '{product.name}' already has correct image")
    else:
        print(f"⚠ MISSING: '{product.name}' - no image mapping found!")
        missing.append(product.name)

db.commit()

print(f"\n{'='*60}")
print(f"✅ Successfully updated {updated}/{len(products)} products")
if missing:
    print(f"⚠ Missing mappings for: {', '.join(missing)}")
else:
    print(f"✅ All products have proper images!")
print(f"{'='*60}")

db.close()
