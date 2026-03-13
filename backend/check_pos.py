from app.database import SessionLocal
from app import models

db = SessionLocal()
configs = db.query(models.POSConfig).all()
for c in configs:
    print(f"ID: {c.id}, Name: {c.name}")

floors = db.query(models.Floor).all()
print("\nFloors:")
for f in floors:
    print(f"ID: {f.id}, Name: {f.name}, POS: {[p.id for p in f.pos_configs]}")
