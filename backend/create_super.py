from app.database import SessionLocal
from app import models, security

db = SessionLocal()

def create_super():
    print("Creating Super User...")
    # diverse username to avoid conflict
    user = db.query(models.User).filter(models.User.username == "super").first()
    if user:
        db.delete(user)
        db.commit()
    
    new_hash = security.get_password_hash("123")
    user = models.User(username="super", password_hash=new_hash, role="admin", is_active=True)
    db.add(user)
    db.commit()
    print("Super user created. Login: super / 123")

if __name__ == "__main__":
    create_super()
