from app.database import engine, Base
from app import models

print("Starting migration...")

# Drop dependent tables first
try:
    print("Dropping order_items...")
    models.OrderItem.__table__.drop(engine, checkfirst=True)
    print("Dropping payments...")
    models.Payment.__table__.drop(engine, checkfirst=True)
    print("Dropping orders...")
    models.Order.__table__.drop(engine, checkfirst=True)
except Exception as e:
    print(f"Error dropping tables: {e}")

# Recreate tables
print("Recreating tables...")
Base.metadata.create_all(bind=engine)

print("Migration complete: Orders table recreated with customer_id.")
