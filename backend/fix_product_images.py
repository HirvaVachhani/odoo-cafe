"""Update ALL products with unique, relevant images based on exact names"""
from app.database import SessionLocal
from app.models import Product

db = SessionLocal()

# Comprehensive mapping - each product gets a unique, relevant image
product_images = {
    # Beverages
    "Espresso": "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=500&q=80",
    "Cappuccino": "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=500&q=80",
    "Latte": "https://images.unsplash.com/photo-1561882468-9110e03e0f78?auto=format&fit=crop&w=500&q=80",
    "Americano": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=500&q=80",
    "Cold Coffee": "https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?auto=format&fit=crop&w=500&q=80",
    "Green Tea": "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=500&q=80",
    "Masala Chai": "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=500&q=80",
    "Fresh Juice": "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=500&q=80",
    
    # Smoothies
    "Mango Tango": "https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?auto=format&fit=crop&w=500&q=80",
    "Berry Blast": "https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=500&q=80",
    "Green Detox": "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=500&q=80",
    
    # Desserts
    "Cheesecake": "https://images.unsplash.com/photo-1524351199678-941a58a3df50?auto=format&fit=crop&w=500&q=80",
    "Ice Cream": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=500&q=80",
    "Brownie": "https://images.unsplash.com/photo-1607920591413-4ec007814c59?auto=format&fit=crop&w=500&q=80",
    "Tiramisu": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=500&q=80",
    
    # Food / Snacks
    "French Fries": "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=500&q=80",
    "Garlic Bread": "https://images.unsplash.com/photo-1573140401552-388e68f9f69a?auto=format&fit=crop&w=500&q=80",
    "Nachos": "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=500&q=80",
    "Spring Rolls": "https://images.unsplash.com/photo-1625395005224-0fce68430dae?auto=format&fit=crop&w=500&q=80",
    "Chicken Wings": "https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=500&q=80",
    
    # Bakery
    "Croissant": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=500&q=80",
    "Muffin": "https://images.unsplash.com/photo-1607958996333-41aef7caefaa?auto=format&fit=crop&w=500&q=80",
    "Bagel": "https://images.unsplash.com/photo-1565020538268-526dba8cd2fd?auto=format&fit=crop&w=500&q=80",
    
    # Wraps
    "Veggie Wrap": "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=500&q=80",
    "Chicken Wrap": "https://images.unsplash.com/photo-1599006933450-61f8e5ddc932?auto=format&fit=crop&w=500&q=80",
    
    # Specials  
    "Chef Special Steak": "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=500&q=80",
    "Lobster Bisque": "https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=500&q=80",
}

# Update each product
updated = 0
for product in db.query(Product).all():
    if product.name in product_images:
        product.image_url = product_images[product.name]
        updated += 1
        print(f"✓ Updated '{product.name}'")
    else:
        # Fallback for any unmapped products
        print(f"⚠ No specific image for '{product.name}' - using generic")
        product.image_url = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=500&q=80"

db.commit()
print(f"\n✅ Updated {updated} products with specific images!")
db.close()
