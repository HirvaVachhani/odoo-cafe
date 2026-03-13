from app.database import SessionLocal, engine
from app import models, security

# Initialize DB
db = SessionLocal()

def seed():
    print("🌱 Starting Seed Process...")

    # 1. Create Categories (with Colors)
    print("--- Seeding Categories ---")
    categories_data = [
        {"name": "Food", "color": "bg-orange-500", "sequence": 0},
        {"name": "Drinks", "color": "bg-blue-500", "sequence": 1},
        {"name": "Pastries", "color": "bg-pink-500", "sequence": 2},
        {"name": "Combo", "color": "bg-red-500", "sequence": 3},
    ]

    for cat in categories_data:
        existing = db.query(models.Category).filter(models.Category.name == cat["name"]).first()
        if not existing:
            new_cat = models.Category(
                name=cat["name"],
                color=cat["color"],
                sequence_order=cat["sequence"]
            )
            db.add(new_cat)
            print(f"   Created Category: {cat['name']}")
    db.commit()

    # 2. Create Products
    print("--- Seeding Products ---")
    products_data = [
        # Food
        {
            "name": "Veg Burger", "price": 99.0, "category": "Food", 
            "uom": "Unit", "tax": 5.0,
            "variants": [
                {"name": "Cheese: Extra", "attr": "Cheese", "val": "Extra", "price": 20.0, "uom": "Unit"}
            ]
        },
        {
            "name": "Paneer Pizza", "price": 250.0, "category": "Food",
            "uom": "Unit", "tax": 5.0,
            "variants": [
                {"name": "Size: Medium", "attr": "Size", "val": "Medium", "price": 0.0, "uom": "Unit"},
                {"name": "Size: Large", "attr": "Size", "val": "Large", "price": 100.0, "uom": "Unit"}
            ]
        },
        # Drinks
        {
            "name": "Masala Chai", "price": 20.0, "category": "Drinks",
            "uom": "Unit", "tax": 5.0,
            "variants": []
        },
        {
            "name": "Cold Coffee", "price": 120.0, "category": "Drinks",
            "uom": "Unit", "tax": 18.0,
            "variants": []
        },
        {
            "name": "Coke Zero", "price": 40.0, "category": "Drinks",
            "uom": "Unit", "tax": 28.0,
            "variants": [
                {"name": "Pack: 6", "attr": "Pack", "val": "6", "price": 200.0, "uom": "Unit"}
            ]
        },
        # Pastries
        {
            "name": "Croissant", "price": 150.0, "category": "Pastries",
            "uom": "Unit", "tax": 18.0,
            "variants": []
        },
        {
            "name": "Blueberry Muffin", "price": 120.0, "category": "Pastries",
            "uom": "Unit", "tax": 18.0,
            "variants": []
        },
        {
            "name": "Cheesecake Slice", "price": 200.0, "category": "Pastries",
            "uom": "Unit", "tax": 18.0,
            "variants": []
        },
        # Sandwiches (under Food)
        {
            "name": "Grilled Cheese Sandwich", "price": 150.0, "category": "Food",
            "uom": "Unit", "tax": 5.0,
            "variants": []
        },
        {
            "name": "Club Sandwich", "price": 180.0, "category": "Food",
            "uom": "Unit", "tax": 5.0,
            "variants": [
                {"name": "Bread: Brown", "attr": "Bread", "val": "Brown", "price": 10.0, "uom": "Unit"}
            ]
        },
        # More Drinks
        {
            "name": "Iced Lemon Tea", "price": 90.0, "category": "Drinks",
            "uom": "Unit", "tax": 5.0,
            "variants": []
        },
        {
            "name": "Fresh Lime Soda", "price": 80.0, "category": "Drinks",
            "uom": "Unit", "tax": 5.0,
            "variants": [
                 {"name": "Type: Sweet", "attr": "Type", "val": "Sweet", "price": 0.0, "uom": "Unit"},
                 {"name": "Type: Salted", "attr": "Type", "val": "Salted", "price": 0.0, "uom": "Unit"}
            ]
        },
        # Pasta & Rice
        {
            "name": "Penne Pasta", "price": 220.0, "category": "Food",
            "uom": "Unit", "tax": 5.0,
            "variants": [
                {"name": "Sauce: White", "attr": "Sauce", "val": "White", "price": 0.0, "uom": "Unit"},
                {"name": "Sauce: Red", "attr": "Sauce", "val": "Red", "price": 0.0, "uom": "Unit"}
            ]
        },
        {
            "name": "Veg Biryani", "price": 180.0, "category": "Food",
            "uom": "Unit", "tax": 5.0,
            "variants": [
                {"name": "Raita: Extra", "attr": "Raita", "val": "Extra", "price": 30.0, "uom": "Unit"}
            ]
        },
        # Appetizers
        {
            "name": "French Fries", "price": 80.0, "category": "Food",
            "uom": "Unit", "tax": 5.0,
            "variants": [
                {"name": "Size: Large", "attr": "Size", "val": "Large", "price": 40.0, "uom": "Unit"}
            ]
        },
        {
            "name": "Cheese Nachos", "price": 150.0, "category": "Food",
            "uom": "Unit", "tax": 5.0,
            "variants": []
        },
        {
            "name": "Spring Rolls", "price": 120.0, "category": "Food",
            "uom": "Unit", "tax": 5.0,
            "variants": [
                {"name": "Count: 6pc", "attr": "Count", "val": "6", "price": 0.0, "uom": "Unit"},
                {"name": "Count: 12pc", "attr": "Count", "val": "12", "price": 100.0, "uom": "Unit"}
            ]
        },
        # More Pastries
        {
            "name": "Chocolate Brownie", "price": 130.0, "category": "Pastries",
            "uom": "Unit", "tax": 18.0,
            "variants": []
        },
        {
            "name": "Apple Pie", "price": 180.0, "category": "Pastries",
            "uom": "Unit", "tax": 18.0,
            "variants": []
        },
        # Combo Meals
        {
            "name": "Burger + Fries Combo", "price": 160.0, "category": "Combo",
            "uom": "Unit", "tax": 5.0,
            "variants": [
                {"name": "Drink: Coke", "attr": "Drink", "val": "Coke", "price": 30.0, "uom": "Unit"},
                {"name": "Drink: Sprite", "attr": "Drink", "val": "Sprite", "price": 30.0, "uom": "Unit"}
            ]
        },
        {
            "name": "Family Pizza Meal", "price": 450.0, "category": "Combo",
            "uom": "Unit", "tax": 5.0,
            "variants": []
        }
    ]
    
    # Image Mapping
    image_map = {
        "Veg Burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500",
        "Paneer Pizza": "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=500",
        "Masala Chai": "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=500",
        "Cold Coffee": "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=500",
        "Coke Zero": "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=500",
        "Croissant": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=500",
        "Blueberry Muffin": "https://images.unsplash.com/photo-1607958996333-41aef7caefaa?auto=format&fit=crop&w=500",
        "Cheesecake Slice": "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=500",
        "Grilled Cheese Sandwich": "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500",
        "Club Sandwich": "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=500",
        "Iced Lemon Tea": "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=500",
        "Fresh Lime Soda": "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=500",
        "Penne Pasta": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=500",
        "Veg Biryani": "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=500",
        "French Fries": "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=500",
        "Cheese Nachos": "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=500",
        "Spring Rolls": "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=500",
        "Chocolate Brownie": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=500",
        "Apple Pie": "https://images.unsplash.com/photo-1568571780765-9276ac8b75a2?auto=format&fit=crop&w=500",
        "Burger + Fries Combo": "https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=500",
        "Family Pizza Meal": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500"
    }

    for p_data in products_data:
        existing = db.query(models.Product).filter(models.Product.name == p_data["name"]).first()
        if not existing:
            new_prod = models.Product(
                name=p_data["name"],
                price=p_data["price"],
                category=p_data["category"],
                uom=p_data["uom"],
                tax_rate=p_data["tax"],
                image_url=image_map.get(p_data["name"]),
                is_available=True
            )
            db.add(new_prod)
            db.commit() # Commit to get ID
            db.refresh(new_prod)
            print(f"   Created Product: {p_data['name']}")

            # Add Variants
            for v_data in p_data["variants"]:
                new_var = models.ProductVariant(
                    product_id=new_prod.id,
                    name=v_data["name"],
                    attribute_name=v_data["attr"],
                    attribute_value=v_data["val"],
                    uom=v_data["uom"],
                    extra_price=v_data["price"]
                )
                db.add(new_var)
            db.commit()
        else:
            # Update Image if missing
            img = image_map.get(p_data["name"])
            if img and existing.image_url != img:
                existing.image_url = img
                db.commit()
                print(f"   Updated Image: {p_data['name']}")
    
    # 3. Create Admin User (if not exists)
    admin = db.query(models.User).filter(models.User.username == "admin").first()
    if not admin:
        print("--- Creating Admin User ---")
        hashed_pw = security.get_password_hash("admin")
        admin_user = models.User(username="admin", password_hash=hashed_pw, role="admin")
        db.add(admin_user)
        db.commit()

    print("✅ Seed Complete!")

    # 4. Create POS Configs
    print("--- Seeding POS Configs ---")
    pos_configs = ["Restaurant", "Odoo Cafe"]
    for config_name in pos_configs:
        existing = db.query(models.POSConfig).filter(models.POSConfig.name == config_name).first()
        if not existing:
            new_config = models.POSConfig(name=config_name, cash_enabled=True, digital_enabled=True)
            db.add(new_config)
            print(f"   Created POS Config: {config_name}")
    db.commit()

if __name__ == "__main__":
    seed()
