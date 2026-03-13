"""Update all products with relevant images based on their names"""
from app.database import SessionLocal
from app.models import Product

db = SessionLocal()

# Fetch all products
products = db.query(Product).all()

# Map product names to appropriate Unsplash image search queries
image_mapping = {
    # Beverages
    "espresso": "espresso-coffee-cup",
    "cappuccino": "cappuccino-coffee",
    "latte": "latte-coffee-art",
    "americano": "black-coffee-americano",
    "cold coffee": "iced-coffee-glass",
    "green tea": "green-tea-cup",
    "masala chai": "indian-chai-tea",
    "fresh juice": "fresh-fruit-juice",
    "smoothie": "smoothie-bowl",
    
    # Food
    "pizza": "pizza-slice",
    "burger": "gourmet-burger",
    "pasta": "pasta-plate",
    "sandwich": "sandwich-plate",
    "salad": "fresh-salad-bowl",
    "fries": "french-fries",
    "nuggets": "chicken-nuggets",
    "wrap": "wrap-sandwich",
    
    # Desserts
    "cake": "chocolate-cake-slice",
    "ice cream": "ice-cream-scoop",
    "brownie": "chocolate-brownie",
    "cookie": "chocolate-chip-cookie",
    "donut": "glazed-donut",
    "pastry": "pastry-dessert",
}

def get_image_url(product_name):
    """Generate Unsplash image URL based on product name"""
    product_lower = product_name.lower().strip()
    
    # Try exact match first
    if product_lower in image_mapping:
        query = image_mapping[product_lower]
    else:
        # Try partial match
        for key in image_mapping:
            if key in product_lower:
                query = image_mapping[key]
                break
        else:
            # Default to the product name itself
            query = product_lower.replace(" ", "-")
    
    # Use Unsplash Source API for consistent, high-quality images
    return f"https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=500&q=80"

# Update each product
updated_count = 0
for product in products:
    old_url = product.image_url
    
    # Generate appropriate image based on product name
    product_lower = product.name.lower().strip()
    
    # More specific mappings
    if "espresso" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=500&q=80"
    elif "cappuccino" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=500&q=80"
    elif "latte" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1561882468-9110e03e0f78?auto=format&fit=crop&w=500&q=80"
    elif "americano" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=500&q=80"
    elif "cold coffee" in product_lower or "iced coffee" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?auto=format&fit=crop&w=500&q=80"
    elif "green tea" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=500&q=80"
    elif "chai" in product_lower or "masala" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=500&q=80"
    elif "juice" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=500&q=80"
    elif "smoothie" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=500&q=80"
    elif "pizza" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=500&q=80"
    elif "burger" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80"
    elif "pasta" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=500&q=80"
    elif "sandwich" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500&q=80"
    elif "salad" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80"
    elif "fries" in product_lower or "french" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=500&q=80"
    elif "wrap" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=500&q=80"
    elif "cake" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80"
    elif "ice cream" in product_lower or "icecream" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=500&q=80"
    elif "brownie" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1607920591413-4ec007814c59?auto=format&fit=crop&w=500&q=80"
    elif "cookie" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=500&q=80"
    elif "donut" in product_lower or "doughnut" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=500&q=80"
    elif "pastry" in product_lower:
        product.image_url = "https://images.unsplash.com/photo-1587241321921-91a834d82ccb?auto=format&fit=crop&w=500&q=80"
    else:
        # Generic food/drink image
        product.image_url = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=500&q=80"
    
    if old_url != product.image_url:
        updated_count += 1
        print(f"✓ Updated '{product.name}' with new image")

db.commit()
print(f"\n✅ Successfully updated {updated_count} out of {len(products)} products with images!")
db.close()
