from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database
from ..manager import manager
from .auth import get_current_user
import json

router = APIRouter(
    prefix="/floors",
    tags=["Floors"]
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/", response_model=schemas.Floor)
async def create_floor(floor: schemas.FloorCreate, db: Session = Depends(get_db)):
    db_floor = models.Floor(name=floor.name)
    
    # M2M POS Configs
    if floor.pos_config_ids:
        configs = db.query(models.POSConfig).filter(models.POSConfig.id.in_(floor.pos_config_ids)).all()
        db_floor.pos_configs = configs
        
    db.add(db_floor)
    db.commit()
    db.refresh(db_floor)
    
    # Auto-create 5 tables
    for i in range(1, 6):
        table = models.Table(
            floor_id=db_floor.id,
            table_number=str(100+i),
            seats=4,
            active=True,
            image_url="http://localhost:5173/assets/table-default.jpg"
        )
        db.add(table)
    
    db.commit()
    db.refresh(db_floor)
    
    # Broadcast Update
    await manager.broadcast(json.dumps({"event": "tables_updated"}))
    
    return db_floor

@router.get("/", response_model=List[schemas.Floor])
def read_floors(db: Session = Depends(get_db)):
    return db.query(models.Floor).all()

@router.put("/{floor_id}", response_model=schemas.Floor)
async def update_floor(floor_id: int, floor: schemas.FloorUpdate, db: Session = Depends(get_db)):
    db_floor = db.query(models.Floor).filter(models.Floor.id == floor_id).first()
    if not db_floor:
        raise HTTPException(status_code=404, detail="Floor not found")
        
    if floor.name:
        db_floor.name = floor.name
    
    if floor.pos_config_ids is not None:
        configs = db.query(models.POSConfig).filter(models.POSConfig.id.in_(floor.pos_config_ids)).all()
        db_floor.pos_configs = configs
        
    db.commit()
    db.refresh(db_floor)
    
    # Broadcast Update
    await manager.broadcast(json.dumps({"event": "tables_updated"}))
    
    return db_floor

@router.delete("/{floor_id}")
async def delete_floor(floor_id: int, db: Session = Depends(get_db)):
    db_floor = db.query(models.Floor).filter(models.Floor.id == floor_id).first()
    if not db_floor:
        raise HTTPException(status_code=404, detail="Floor not found")
    
    db.delete(db_floor)
    db.commit()
    
    # Broadcast Update
    await manager.broadcast(json.dumps({"event": "tables_updated"}))
    
    return {"ok": True}

@router.put("/tables/{table_id}", response_model=schemas.Table)
async def update_table(table_id: int, table: schemas.TableUpdate, db: Session = Depends(get_db)):
    db_table = db.query(models.Table).filter(models.Table.id == table_id).first()
    if not db_table:
        raise HTTPException(status_code=404, detail="Table not found")
        
    if table.table_number is not None:
        db_table.table_number = table.table_number
    if table.seats is not None:
        db_table.seats = table.seats
    if table.active is not None:
        db_table.active = table.active
        # If deactivating, also unbook to prevent ghost bookings
        if table.active is False:
             db_table.is_booked = False
    if table.is_booked is not None:
        db_table.is_booked = table.is_booked
    if table.image_url is not None:
        db_table.image_url = table.image_url
        
    db.commit()
    db.refresh(db_table)
    
    # Broadcast Update
    await manager.broadcast(json.dumps({"event": "tables_updated"}))
    
    return db_table

@router.post("/{floor_id}/tables", response_model=schemas.Table)
async def create_table(floor_id: int, table: schemas.TableCreate, db: Session = Depends(get_db)):
    db_table = models.Table(**table.dict(exclude={'floor_id'}))
    db_table.floor_id = floor_id
    
    # Auto Image
    if not db_table.image_url:
        db_table.image_url = "http://localhost:5173/assets/table-default.jpg"
            
    db.add(db_table)
    db.commit()
    db.refresh(db_table)
    
    # Broadcast Update
    await manager.broadcast(json.dumps({"event": "tables_updated"}))
    
    return db_table
    
@router.delete("/tables/{table_id}")
async def delete_table(table_id: int, db: Session = Depends(get_db)):
    db.query(models.Table).filter(models.Table.id == table_id).delete()
    db.commit()
    
    # Broadcast Update
    await manager.broadcast(json.dumps({"event": "tables_updated"}))
    return {"ok": True}

@router.post("/tables/duplicate", response_model=List[schemas.Table])
async def duplicate_tables(table_ids: List[int] = Body(...), db: Session = Depends(get_db)):
    new_tables = []
    original_tables = db.query(models.Table).filter(models.Table.id.in_(table_ids)).all()
    
    for t in original_tables:
        new_t = models.Table(
            floor_id=t.floor_id,
            table_number=f"{t.table_number} (Copy)",
            seats=t.seats,
            active=t.active
        )
        db.add(new_t)
        new_tables.append(new_t)
        
    db.commit()
    # Refresh all
    for t in new_tables:
        db.refresh(t)
        
    # Broadcast Update
    await manager.broadcast(json.dumps({"event": "tables_updated"}))
    
    return new_tables
