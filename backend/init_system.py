"""
Initialize the Restaurant POS system with admin user and seed data
"""
from app.database import SessionLocal
from app import models, security
import sys

db = SessionLocal()

def create_admin_user():
    """Create admin user if not exists"""
    print("🔧 Creating admin user...")
    try:
        # Check if admin exists
        user = db.query(models.User).filter(models.User.username == "admin").first()
        if user:
            print("✅ Admin user already exists")
            return user
        
        # Create new admin user
        password_hash = security.get_password_hash("admin")
        user = models.User(
            username="admin",
            email="admin@odoo.cafe",
            name="Admin User",
            password_hash=password_hash,
            role="admin",
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        print("✅ Admin user created successfully (username: admin, password: admin)")
        return user
    except Exception as e:
        print(f"❌ Error creating admin user: {e}")
        db.rollback()
        return None

def seed_floors_and_tables():
    """Seed default floors and tables"""
    print("\n🌱 Seeding floors and tables...")
    try:
        # Get or create POS config
        pos = db.query(models.POSConfig).first()
        if not pos:
            pos = models.POSConfig(name="Odoo Cafe - Main POS")
            db.add(pos)
            db.commit()
            db.refresh(pos)
            print(f"✅ Created POS Config: {pos.name}")
        else:
            print(f"✅ Using existing POS Config: {pos.name}")
        
        # Create Main Hall floor
        main_hall = db.query(models.Floor).filter(models.Floor.name == "Main Hall").first()
        if not main_hall:
            main_hall = models.Floor(name="Main Hall")
            db.add(main_hall)
            db.commit()
            db.refresh(main_hall)
            print("✅ Created floor: Main Hall")
        
        # Associate POS with floor
        if pos not in main_hall.pos_configs:
            main_hall.pos_configs.append(pos)
            db.commit()
        
        # Create tables for Main Hall (Tables 1-5)
        for i in range(1, 6):
            table = db.query(models.Table).filter(
                models.Table.floor_id == main_hall.id,
                models.Table.table_number == str(i)
            ).first()
            if not table:
                table = models.Table(
                    table_number=str(i),
                    seats=4,
                    floor_id=main_hall.id
                )
                db.add(table)
        
        # Create Patio floor
        patio = db.query(models.Floor).filter(models.Floor.name == "Patio").first()
        if not patio:
            patio = models.Floor(name="Patio")
            db.add(patio)
            db.commit()
            db.refresh(patio)
            print("✅ Created floor: Patio")
        
        # Associate POS with patio
        if pos not in patio.pos_configs:
            patio.pos_configs.append(pos)
            db.commit()
        
        # Create tables for Patio (Tables 6-7)
        for i in range(6, 8):
            table = db.query(models.Table).filter(
                models.Table.floor_id == patio.id,
                models.Table.table_number == str(i)
            ).first()
            if not table:
                table = models.Table(
                    table_number=str(i),
                    seats=2,
                    floor_id=patio.id
                )
                db.add(table)
        
        db.commit()
        print("✅ Tables created successfully")
        
        return True
    except Exception as e:
        print(f"❌ Error seeding floors: {e}")
        db.rollback()
        return False

def create_sample_products():
    """Create some sample products"""
    print("\n🍽️  Creating sample products...")
    try:
        # Create categories
        beverages = db.query(models.Category).filter(models.Category.name == "Beverages").first()
        if not beverages:
            beverages = models.Category(name="Beverages")
            db.add(beverages)
            db.commit()
            db.refresh(beverages)
        
        food = db.query(models.Category).filter(models.Category.name == "Food").first()
        if not food:
            food = models.Category(name="Food")
            db.add(food)
            db.commit()
            db.refresh(food)
        
        # Sample products
        products_data = [
            {"name": "Coffee", "price": 50.0, "category_id": beverages.id},
            {"name": "Tea", "price": 30.0, "category_id": beverages.id},
            {"name": "Sandwich", "price": 120.0, "category_id": food.id},
            {"name": "Burger", "price": 150.0, "category_id": food.id},
            {"name": "Pizza", "price": 250.0, "category_id": food.id},
        ]
        
        for prod_data in products_data:
            existing = db.query(models.Product).filter(models.Product.name == prod_data["name"]).first()
            if not existing:
                product = models.Product(**prod_data)
                db.add(product)
        
        db.commit()
        print("✅ Sample products created")
        return True
    except Exception as e:
        print(f"❌ Error creating products: {e}")
        db.rollback()
        return False

def main():
    print("="*50)
    print("🚀 Restaurant POS System Initialization")
    print("="*50)
    
    # Create admin user
    user = create_admin_user()
    if not user:
        print("\n❌ Failed to create admin user. Exiting.")
        sys.exit(1)
    
    # Seed floors and tables
    if not seed_floors_and_tables():
        print("\n⚠️  Warning: Failed to seed floors and tables")
    
    # Create sample products
    if not create_sample_products():
        print("\n⚠️  Warning: Failed to create sample products")
    
    print("\n" + "="*50)
    print("✅ INITIALIZATION COMPLETE!")
    print("="*50)
    print("\n📋 Login Credentials:")
    print("   Username: admin")
    print("   Password: admin")
    print("\n🌐 Access the system:")
    print("   Frontend: http://localhost:5173")
    print("   Backend:  http://localhost:8000")
    print("   API Docs: http://localhost:8000/docs")
    print("\n🎉 Your Restaurant POS system is ready to use!")
    print("="*50)
    
    db.close()

if __name__ == "__main__":
    main()
