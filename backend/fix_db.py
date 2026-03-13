from app.database import engine, Base
from app import models

print("Creating all tables...")
try:
 # Create database tables
    try:
        print("Dropping tables to ensure schema match...")
        models.POSSession.__table__.drop(bind=engine, checkfirst=True)
        models.Category.__table__.drop(bind=engine, checkfirst=True)
        models.Customer.__table__.drop(bind=engine, checkfirst=True)
        models.OrderItem.__table__.drop(bind=engine, checkfirst=True) # Dep on Product/Variant
        models.ProductVariant.__table__.drop(bind=engine, checkfirst=True)
        models.Product.__table__.drop(bind=engine, checkfirst=True)
        print("Dropped.")
    except Exception as e:
        print(f"Drop warning: {e}")

    Base.metadata.create_all(bind=engine)
    print("Tables created successfully!")
except Exception as e:
    print(f"Error creating tables: {e}")
