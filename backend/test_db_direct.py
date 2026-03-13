from app.database import SessionLocal
from app import models, security

db = SessionLocal()

try:
    print("Testing database connection...")
    
    # Test query
    users = db.query(models.User).all()
    print(f"Found {len(users)} existing users")
    
    for user in users:
        print(f"  - {user.username} ({user.email})")
    
    # Try to create user
    print("\nAttempting to create admin user...")
    existing = db.query(models.User).filter(models.User.username == "admin").first()
    
    if existing:
        print("Admin already exists!")
    else:
        password_hash = security.get_password_hash("admin")
        new_user = models.User(
            username="admin",
            email="admin@odoo.cafe",
            name="Admin User",
            password_hash=password_hash,
            role="admin",
            is_active=True
        )
        db.add(new_user)
        db.commit()
        print("✅ Admin user created successfully!")
        
except Exception as e:
    import traceback
    print(f"\n❌ ERROR: {e}")
    print("\nFull traceback:")
    traceback.print_exc()
finally:
    db.close()
