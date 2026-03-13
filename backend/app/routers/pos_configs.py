from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database
from .auth import get_current_user

router = APIRouter(
    prefix="/pos/configs",
    tags=["POS Config"]
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/", response_model=List[schemas.POSConfig])
def get_pos_configs(db: Session = Depends(get_db)):
    """Get all POS configurations"""
    configs = db.query(models.POSConfig).all()
    return configs

@router.post("/", response_model=schemas.POSConfig)
def create_pos_config(
    config: schemas.POSConfigCreate, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Create a new POS configuration"""
    db_config = models.POSConfig(
        name=config.name,
        cash_enabled=config.cash_enabled,
        digital_enabled=config.digital_enabled,
        upi_enabled=config.upi_enabled,
        upi_id=config.upi_id
    )
    db.add(db_config)
    
    # Auto-assign All Existing Floors to this new POS
    all_floors = db.query(models.Floor).all()
    for floor in all_floors:
        floor.pos_configs.append(db_config)
        
    db.commit()
    db.refresh(db_config)
    return db_config

@router.put("/{config_id}", response_model=schemas.POSConfig)
def update_pos_config(
    config_id: int,
    config: schemas.POSConfigUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Update a POS configuration"""
    db_config = db.query(models.POSConfig).filter(models.POSConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="POS Config not found")
    
    if config.name is not None:
        db_config.name = config.name
    if config.cash_enabled is not None:
        db_config.cash_enabled = config.cash_enabled
    if config.digital_enabled is not None:
        db_config.digital_enabled = config.digital_enabled
    if config.upi_enabled is not None:
        db_config.upi_enabled = config.upi_enabled
    if config.upi_id is not None:
        db_config.upi_id = config.upi_id
    
    db.commit()
    db.refresh(db_config)
    return db_config

@router.delete("/{config_id}")
def delete_pos_config(
    config_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Delete a POS configuration"""
    db_config = db.query(models.POSConfig).filter(models.POSConfig.id == config_id).first()
    if not db_config:
        raise HTTPException(status_code=404, detail="POS Config not found")
    
    db.delete(db_config)
    db.commit()
    return {"message": "POS Config deleted successfully"}
