from app.database import SessionLocal
from app import models, security

db = SessionLocal()

def reset():
    print("Resetting Admin Password...")
    user = db.query(models.User).filter(models.User.username == "admin").first()
    if user:
        new_hash = security.get_password_hash("admin")
        user.password_hash = new_hash
        db.commit()
        print("Admin password reset to: admin")
    else:
        print("Admin user not found! Creating...")
        new_hash = security.get_password_hash("admin")
        user = models.User(username="admin", password_hash=new_hash, role="admin")
        db.add(user)
        db.commit()
        print("Admin user created: admin / admin")

if __name__ == "__main__":
    reset()
