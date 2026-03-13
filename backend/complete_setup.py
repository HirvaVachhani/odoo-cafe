"""
Complete Database Initialization Script
Creates admin user, seeds floors/tables, and adds sample products
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine, Base
from app import models
from passlib.context import CryptContext

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password):
    return pwd_context.hash(password)

# Create all tables
print("Creating database tables...")
Base.metadata.create_all(bind=engine)
print("✅ Tables created/verified\n")

db = SessionLocal()

try:
    # 1. Create Admin User
    print("=" * 60)
    print("STEP 1: Creating Admin User")
    print("=" * 60)
    
    admin = db.query(models.User).filter(models.User.username == "admin").first()
    if admin:
        print(f"✅ Admin user already exists: {admin.username} ({admin.email})")
    else:
        admin = models.User(
            username="admin",
            email="admin@odoo.cafe",
            name="Admin User",
            password_hash=get_password_hash("admin"),
            role="admin",
            is_active=True
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        print(f"✅ Created admin user: {admin.username}")
    
    # 2. Create POS Config
    print("\n" + "=" * 60)
    print("STEP 2: Creating POS Configuration")
    print("=" * 60)
    
    pos = db.query(models.POSConfig).first()
    if not pos:
        pos = models.POSConfig(
            name="Odoo Cafe - Main POS",
            cash_enabled=True,
            digital_enabled=True,
            upi_enabled=True,
            upi_id="odoo.cafe@upi"
        )
        db.add(pos)
        db.commit()
        db.refresh(pos)
        print(f"✅ Created POS Config: {pos.name}")
    else:
        print(f"✅ POS Config exists: {pos.name}")
    
    # 3. Create Categories
    print("\n" + "=" * 60)
    print("STEP 3: Creating Product Categories")
    print("=" * 60)
    
    categories_data = [
        {"name": "Beverages", "color": "bg-blue-500"},
        {"name": "Food", "color": "bg-green-500"},
        {"name": "Desserts", "color": "bg-pink-500"},
        {"name": "Snacks", "color": "bg-yellow-500"}
    ]
    
    for cat_data in categories_data:
        cat = db.query(models.Category).filter(models.Category.name == cat_data["name"]).first()
        if not cat:
            cat = models.Category(**cat_data)
            db.add(cat)
            print(f"✅ Created category: {cat_data['name']}")
        else:
            print(f"✅ Category exists: {cat_data['name']}")
    
    db.commit()
    
    # 4. Create Floors and Tables
    print("\n" + "=" * 60)
    print("STEP 4: Creating Floors and Tables")
    print("=" * 60)
    
    # Main Hall
    main_hall = db.query(models.Floor).filter(models.Floor.name == "Main Hall").first()
    if not main_hall:
        main_hall = models.Floor(name="Main Hall")
        db.add(main_hall)
        db.commit()
        db.refresh(main_hall)
        print(f"✅ Created floor: Main Hall")
    else:
        print(f"✅ Floor exists: Main Hall")
    
    # Associate with POS
    if pos not in main_hall.pos_configs:
        main_hall.pos_configs.append(pos)
        db.commit()
    
    # Create tables for Main Hall
    for i in range(1, 6):
        table = db.query(models.Table).filter(
            models.Table.floor_id == main_hall.id,
            models.Table.table_number == str(i)
        ).first()
        if not table:
            table = models.Table(
                floor_id=main_hall.id,
                table_number=str(i),
                seats=4,
                active=True
            )
            db.add(table)
            print(f"  ✅ Created Table {i} (4 seats)")
    
    # Patio
    patio = db.query(models.Floor).filter(models.Floor.name == "Patio").first()
    if not patio:
        patio = models.Floor(name="Patio")
        db.add(patio)
        db.commit()
        db.refresh(patio)
        print(f"✅ Created floor: Patio")
    else:
        print(f"✅ Floor exists: Patio")
    
    if pos not in patio.pos_configs:
        patio.pos_configs.append(pos)
        db.commit()
    
    # Create tables for Patio
    for i in range(6, 9):
        table = db.query(models.Table).filter(
            models.Table.floor_id == patio.id,
            models.Table.table_number == str(i)
        ).first()
        if not table:
            table = models.Table(
                floor_id=patio.id,
                table_number=str(i),
                seats=2,
                active=True
            )
            db.add(table)
            print(f"  ✅ Created Table {i} (2 seats)")
    
    db.commit()
    
    # 5. Create Sample Products
    print("\n" + "=" * 60)
    print("STEP 5: Creating Sample Products")
    print("=" * 60)
    
    products_data = [
        {"name": "Espresso", "price": 60.0, "category": "Beverages", "description": "Strong Italian coffee"},
        {"name": "Cappuccino", "price": 80.0, "category": "Beverages", "description": "Coffee with steamed milk"},
        {"name": "Green Tea", "price": 40.0, "category": "Beverages", "description": "Organic green tea"},
        {"name": "Cold Coffee", "price": 90.0, "category": "Beverages", "description": "Iced coffee with milk"},
        
        {"name": "Club Sandwich", "price": 150.0, "category": "Food", "description": "Triple-decker sandwich"},
        {"name": "Margherita Pizza", "price": 250.0, "category": "Food", "description": "Classic pizza with cheese"},
        {"name": "Pasta Alfredo", "price": 200.0, "category": "Food", "description": "Creamy pasta"},
        {"name": "Burger", "price": 180.0, "category": "Food", "description": "Chicken burger with fries"},
        
        {"name": "Chocolate Cake", "price": 120.0, "category": "Desserts", "description": "Rich chocolate cake"},
        {"name": "Ice Cream", "price": 70.0, "category": "Desserts", "description": "Vanilla ice cream"},
        
        {"name": "French Fries", "price": 80.0, "category": "Snacks", "description": "Crispy fries"},
        {"name": "Garlic Bread", "price": 90.0, "category": "Snacks", "description": "Toasted garlic bread"},
    ]
    
    for prod_data in products_data:
        product = db.query(models.Product).filter(models.Product.name == prod_data["name"]).first()
        if not product:
            product = models.Product(
                name=prod_data["name"],
                price=prod_data["price"],
                category=prod_data["category"],
                description=prod_data.get("description", ""),
                is_available=True,
                tax_rate=5.0  # 5% tax
            )
            db.add(product)
            print(f"✅ Created product: {prod_data['name']} (₹{prod_data['price']})")
    
    db.commit()
    
    # Summary
    print("\n" + "=" * 60)
    print("DATABASE INITIALIZATION COMPLETE! 🎉")
    print("=" * 60)
    
    print(f"\n📊 Database Summary:")
    print(f"  👤 Users: {db.query(models.User).count()}")
    print(f"  🏢 Floors: {db.query(models.Floor).count()}")
    print(f"  🪑 Tables: {db.query(models.Table).count()}")
    print(f"  🍽️  Products: {db.query(models.Product).count()}")
    print(f"  📂 Categories: {db.query(models.Category).count()}")
    print(f"  💼 POS Configs: {db.query(models.POSConfig).count()}")
    
    print(f"\n🔑 Login Credentials:")
    print(f"  Username: admin")
    print(f"  Password: admin")
    print(f"  Email: admin@odoo.cafe")
    
    print(f"\n🌐 Access Points:")
    print(f"  Frontend:  http://localhost:5173")
    print(f"  Backend:   http://localhost:8000")
    print(f"  API Docs:  http://localhost:8000/docs")
    
    print(f"\n✅ All database connections verified and working!")
    print("=" * 60)

except Exception as e:
    import traceback
    print(f"\n❌ ERROR during initialization: {e}")
    print("\nFull traceback:")
    traceback.print_exc()
    db.rollback()
    sys.exit(1)
finally:
    db.close()
