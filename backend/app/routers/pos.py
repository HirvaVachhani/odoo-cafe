from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database
from .auth import get_current_user
from datetime import datetime

router = APIRouter(
    prefix="/pos",
    tags=["POS Operations"]
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Floor & Table Management
@router.post("/floors", response_model=schemas.Floor)
def create_floor(floor: schemas.FloorCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db_floor = models.Floor(name=floor.name)
    db.add(db_floor)
    db.commit()
    db.refresh(db_floor)
    
    for table_data in floor.tables:
        db_table = models.Table(
            floor_id=db_floor.id,
            table_number=table_data.table_number,
            seats=table_data.seats
        )
        db.add(db_table)
    
    db.commit()
    db.refresh(db_floor)
    return db_floor

@router.get("/floors", response_model=List[schemas.Floor])
def get_floors(db: Session = Depends(get_db)):
    return db.query(models.Floor).all()

@router.post("/tables", response_model=schemas.Table)
def create_table(table: schemas.TableCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db_table = models.Table(
        floor_id=table.floor_id,
        table_number=table.table_number,
        seats=table.seats
    )
    db.add(db_table)
    db.commit()
    db.refresh(db_table)
    return db_table

# Session Management
@router.post("/sessions", response_model=schemas.POSSession)
def open_session(session_in: schemas.POSSessionCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    # Check for existing open session for this config
    existing_session = db.query(models.POSSession).filter(
        models.POSSession.config_id == session_in.config_id,
        models.POSSession.state == "opened"
    ).first()
    
    if existing_session:
        return existing_session

    # Create new if none exists
    db_session = models.POSSession(
        user_id=session_in.user_id,
        config_id=session_in.config_id,
        start_time=datetime.utcnow(),
        state="opened"
    )
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session

@router.get("/sessions", response_model=List[schemas.POSSession])
def get_sessions(db: Session = Depends(get_db)):
    return db.query(models.POSSession).order_by(models.POSSession.start_time.desc()).limit(20).all()

@router.put("/sessions/{session_id}/close", response_model=schemas.POSSession)
def close_session(session_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db_session = db.query(models.POSSession).filter(models.POSSession.id == session_id).first()
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    db_session.end_time = datetime.utcnow()
    db_session.state = "closed"
    # Calculate total sales from orders
    calculated_total = 0
    order_count = 0
    for order in db_session.orders:
        if order.payment_status == "paid":
            calculated_total += order.total_amount
            order_count += 1
            
    print(f"DEBUG: Closing Session {session_id}. Orders: {len(db_session.orders)}, Paid: {order_count}, CalcTotal: {calculated_total}, CurrentTotal: {db_session.total_sales}")

    # If calculation is 0 but we have a running total, keep the running total (Safety Fallback)
    if calculated_total == 0 and (db_session.total_sales or 0) > 0:
        print("WARNING: Recalculation returned 0 but session had sales. Keeping existing total.")
        pass # Keep existing db_session.total_sales
    else:
        db_session.total_sales = calculated_total
    
    db.commit()
    db.refresh(db_session)
    return db_session
