from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base, SessionLocal
from .routers import auth, products, pos, orders, websocket, customers, categories, pos_configs, floors, analytics, mobile
from . import models
from fastapi.staticfiles import StaticFiles
import os

# Create database tables
try:
    pass
except Exception as e:
    print(f"Drop warning: {e}")

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Odoo Cafe POS API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all for hackathon simplicity/port changes
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to Odoo Cafe POS API"}

app.include_router(auth.router)
app.include_router(products.router)
app.include_router(pos.router)
app.include_router(orders.router)
app.include_router(websocket.router)
app.include_router(customers.router)
app.include_router(categories.router)
app.include_router(pos_configs.router)
app.include_router(floors.router)
app.include_router(analytics.router)
app.include_router(mobile.router)

os.makedirs("static/uploads", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/debug/seed_floors")
def seed_floors_endpoint():
    db = SessionLocal()
    try:
        # Target POS 3 explicitly as per request
        target_pos_id = 3
        pos = db.query(models.POSConfig).filter(models.POSConfig.id == target_pos_id).first()
        
        # If not 3, try 1, or create
        if not pos:
            # Try finding any
            pos = db.query(models.POSConfig).first()
        
        if not pos:
             pos = models.POSConfig(name="Odoo Cafe - POS 1")
             db.add(pos)
             db.commit()
             db.refresh(pos)
             print(f"Created Default POS {pos.id}")
        
        print(f"Seeding for POS ID: {pos.id} ({pos.name})")

        # Floors
        f1 = db.query(models.Floor).filter(models.Floor.name == "Main Hall").first()
        if not f1:
            f1 = models.Floor(name="Main Hall")
            db.add(f1)
            db.commit()
            db.refresh(f1)
        
        if pos not in f1.pos_configs:
            f1.pos_configs.append(pos)
            
        for i in range(1, 6):
            if not db.query(models.Table).filter(models.Table.floor_id==f1.id, models.Table.table_number==str(i)).first():
                db.add(models.Table(table_number=str(i), seats=4, floor_id=f1.id))
                
        f2 = db.query(models.Floor).filter(models.Floor.name == "Patio").first()
        if not f2:
            f2 = models.Floor(name="Patio")
            db.add(f2)
            db.commit()
            db.refresh(f2)
        
        if pos not in f2.pos_configs:
            f2.pos_configs.append(pos)
            
        for i in range(6, 8):
             if not db.query(models.Table).filter(models.Table.floor_id==f2.id, models.Table.table_number==str(i)).first():
                db.add(models.Table(table_number=str(i), seats=2, floor_id=f2.id))
        
        db.commit()
        return {
            "status": "seeded", 
            "pos_id": pos.id, 
            "pos_name": pos.name,
            "floors_assigned": [f1.name, f2.name]
        }
    except Exception as e:
        return {"error": str(e)}
    finally:
        db.close()
