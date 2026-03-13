"""
Add delicious products with perfect matching food photos to the POS system
"""
import sys
import os
import shutil
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

# Image mappings - from generated images
IMAGE_MAPPING = {
    "pizza": "pizza_product_1769439730372.png",
    "burger": "burger_product_1769439743719.png",
    "pasta": "pasta_product_1769439759556.png",
    "salad": "salad_product_1769439773477.png",
    "fries": "fries_product_1769439787891.png",
    "cappuccino": "cappuccino_product_1769439801155.png",
    "chocolate_cake": "chocolate_cake_product_1769439814449.png",
    "smoothie": "smoothie_product_1769439827723.png",
    "wrap": "wrap_product_1769439842915.png",
    "sandwich": "sandwich_product_1769439857025.png",
    "croissant": "croissant_product_1769439887493.png",
    "brownie": "brownie_product_1769439902949.png",
    "nachos": "nachos_product_1769439918428.png",
    "ice_cream": "ice_cream_product_1769439930956.png",
    "steak": "steak_product_1769439950092.png",
}

# Source directory where images are stored
BRAIN_DIR = Path(r"C:\Users\Samar\.gemini\antigravity\brain\efd747e3-2bf1-44e0-a4ba-8d6d68ad03ca")
BACKEND_DIR = Path(__file__).parent
STATIC_DIR = BACKEND_DIR / "static" / "uploads"

# Ensure static uploads directory exists
STATIC_DIR.mkdir(parents=True, exist_ok=True)

def copy_image_to_static(image_key):
    """Copy generated image from brain directory to static uploads"""
    source_file = BRAIN_DIR / IMAGE_MAPPING[image_key]
    if source_file.exists():
        dest_file = STATIC_DIR / IMAGE_MAPPING[image_key]
        shutil.copy2(source_file, dest_file)
        print(f"  📸 Copied image: {IMAGE_MAPPING[image_key]}")
        return f"/static/uploads/{IMAGE_MAPPING[image_key]}"
    else:
        print(f"  ⚠️  Image not found: {source_file}")
        return None

# Product database with categories and images
PRODUCTS_DATA = [
    # Italian - Pizzas & Pasta
    {
        "name": "Margherita Pizza",
        "price": 250.0,
        "category": "Italian",
        "description": "Classic pizza with fresh mozzarella, basil, and tomato sauce",
        "tax_rate": 5.0,
        "image_key": "pizza"
    },
    {
        "name": "Pepperoni Pizza",
        "price": 299.0,
        "category": "Italian",
        "description": "Pizza topped with pepperoni and extra cheese",
        "tax_rate": 5.0,
        "image_key": "pizza"
    },
    {
        "name": "Carbonara Pasta",
        "price": 220.0,
        "category": "Italian",
        "description": "Creamy pasta with bacon, egg, and parmesan",
        "tax_rate": 5.0,
        "image_key": "pasta"
    },
    {
        "name": "Alfredo Pasta",
        "price": 210.0,
        "category": "Italian",
        "description": "Pasta with creamy white sauce and parmesan",
        "tax_rate": 5.0,
        "image_key": "pasta"
    },
    
    # Burgers & Sandwiches
    {
        "name": "Classic Burger",
        "price": 180.0,
        "category": "Burgers",
        "description": "Beef burger with lettuce, tomato, and cheese",
        "tax_rate": 5.0,
        "image_key": "burger"
    },
    {
        "name": "Cheese Burger",
        "price": 200.0,
        "category": "Burgers",
        "description": "Double cheese burger with special sauce",
        "tax_rate": 5.0,
        "image_key": "burger"
    },
    {
        "name": "Club Sandwich",
        "price": 150.0,
        "category": "Sandwiches",
        "description": "Triple-layer sandwich with chicken, bacon, and veggies",
        "tax_rate": 5.0,
        "image_key": "sandwich"
    },
    {
        "name": "Grilled Chicken Sandwich",
        "price": 140.0,
        "category": "Sandwiches",
        "description": "Grilled chicken with mayo and lettuce",
        "tax_rate": 5.0,
        "image_key": "sandwich"
    },
    
    # Wraps & Salads
    {
        "name": "Chicken Wrap",
        "price": 160.0,
        "category": "Wraps",
        "description": "Grilled chicken with fresh vegetables in tortilla",
        "tax_rate": 5.0,
        "image_key": "wrap"
    },
    {
        "name": "Veggie Wrap",
        "price": 130.0,
        "category": "Wraps",
        "description": "Fresh vegetables and hummus in tortilla",
        "tax_rate": 5.0,
        "image_key": "wrap"
    },
    {
        "name": "Caesar Salad",
        "price": 160.0,
        "category": "Salads",
        "description": "Fresh romaine with Caesar dressing and croutons",
        "tax_rate": 5.0,
        "image_key": "salad"
    },
    {
        "name": "Garden Salad",
        "price": 140.0,
        "category": "Salads",
        "description": "Mixed greens with cherry tomatoes and cucumbers",
        "tax_rate": 5.0,
        "image_key": "salad"
    },
    
    # Snacks & Sides
    {
        "name": "French Fries",
        "price": 80.0,
        "category": "Sides",
        "description": "Crispy golden fries with ketchup",
        "tax_rate": 5.0,
        "image_key": "fries"
    },
    {
        "name": "Loaded Nachos",
        "price": 180.0,
        "category": "Snacks",
        "description": "Nachos with cheese, jalapeños, and guacamole",
        "tax_rate": 5.0,
        "image_key": "nachos"
    },
    {
        "name": "Cheese Fries",
        "price": 120.0,
        "category": "Sides",
        "description": "Fries topped with melted cheese",
        "tax_rate": 5.0,
        "image_key": "fries"
    },
    
    # Beverages - Coffee & Smoothies
    {
        "name": "Cappuccino",
        "price": 120.0,
        "category": "Beverages",
        "description": "Espresso with steamed milk and foam",
        "tax_rate": 5.0,
        "image_key": "cappuccino"
    },
    {
        "name": "Latte",
        "price": 130.0,
        "category": "Beverages",
        "description": "Espresso with steamed milk and latte art",
        "tax_rate": 5.0,
        "image_key": "cappuccino"
    },
    {
        "name": "Mango Smoothie",
        "price": 140.0,
        "category": "Smoothies",
        "description": "Fresh mango smoothie with yogurt",
        "tax_rate": 5.0,
        "image_key": "smoothie"
    },
    {
        "name": "Berry Blast Smoothie",
        "price": 150.0,
        "category": "Smoothies",
        "description": "Mixed berries smoothie with banana",
        "tax_rate": 5.0,
        "image_key": "smoothie"
    },
    
    # Desserts
    {
        "name": "Chocolate Lava Cake",
        "price": 180.0,
        "category": "Desserts",
        "description": "Warm chocolate cake with molten center",
        "tax_rate": 5.0,
        "image_key": "chocolate_cake"
    },
    {
        "name": "Brownie",
        "price": 120.0,
        "category": "Desserts",
        "description": "Fudgy chocolate brownie with nuts",
        "tax_rate": 5.0,
        "image_key": "brownie"
    },
    {
        "name": "Ice Cream Sundae",
        "price": 140.0,
        "category": "Desserts",
        "description": "Three scoops with toppings",
        "tax_rate": 5.0,
        "image_key": "ice_cream"
    },
    
    # Bakery
    {
        "name": "Croissant",
        "price": 80.0,
        "category": "Bakery",
        "description": "Buttery French croissant",
        "tax_rate": 5.0,
        "image_key": "croissant"
    },
    {
        "name": "Chocolate Croissant",
        "price": 100.0,
        "category": "Bakery",
        "description": "Croissant filled with chocolate",
        "tax_rate": 5.0,
        "image_key": "croissant"
    },
    
    # Specials
    {
        "name": "Grilled Steak",
        "price": 450.0,
        "category": "Specials",
        "description": "Premium ribeye steak with vegetables",
        "tax_rate": 18.0,
        "image_key": "steak"
    },
]

def main():
    db = SessionLocal()
    
    try:
        print("=" * 70)
        print("🍕 ADDING DELICIOUS PRODUCTS WITH PERFECT MATCHING PHOTOS 🍔")
        print("=" * 70)
        print()
        
        # Copy all unique images first
        print("📸 Copying product images to static folder...")
        unique_images = set(p["image_key"] for p in PRODUCTS_DATA)
        for image_key in unique_images:
            copy_image_to_static(image_key)
        print()
        
        # Add products to database
        print("🍽️  Adding products to database...")
        added_count = 0
        updated_count = 0
        
        for prod_data in PRODUCTS_DATA:
            # Check if product already exists
            existing = db.query(models.Product).filter(
                models.Product.name == prod_data["name"]
            ).first()
            
            image_url = f"/static/uploads/{IMAGE_MAPPING[prod_data['image_key']]}"
            
            if existing:
                # Update existing product with image
                existing.price = prod_data["price"]
                existing.category = prod_data["category"]
                existing.description = prod_data["description"]
                existing.tax_rate = prod_data["tax_rate"]
                existing.image_url = image_url
                existing.is_available = True
                updated_count += 1
                print(f"  ✏️  Updated: {prod_data['name']} - ₹{prod_data['price']} ({prod_data['category']})")
            else:
                # Create new product
                product = models.Product(
                    name=prod_data["name"],
                    price=prod_data["price"],
                    category=prod_data["category"],
                    description=prod_data["description"],
                    tax_rate=prod_data["tax_rate"],
                    image_url=image_url,
                    is_available=True
                )
                db.add(product)
                added_count += 1
                print(f"  ✅ Added: {prod_data['name']} - ₹{prod_data['price']} ({prod_data['category']})")
        
        db.commit()
        
        print()
        print("=" * 70)
        print(f"✅ SUCCESS!")
        print(f"  • Added {added_count} new products")
        print(f"  • Updated {updated_count} existing products")
        print(f"  • Total products processed: {len(PRODUCTS_DATA)}")
        print()
        print("🎉 Your POS system now has delicious products with beautiful photos!")
        print("=" * 70)
        
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
