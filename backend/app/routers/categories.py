from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database

router = APIRouter(
    prefix="/categories",
    tags=["Category Management"]
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/", response_model=List[schemas.Category])
def read_categories(db: Session = Depends(get_db)):
    # Return ordered by sequence
    return db.query(models.Category).order_by(models.Category.sequence_order).all()

@router.post("/", response_model=schemas.Category)
def create_category(category: schemas.CategoryCreate, db: Session = Depends(get_db)):
    if db.query(models.Category).filter(models.Category.name == category.name).first():
        raise HTTPException(status_code=400, detail="Category already exists")
    
    # Auto-assign sequence to be last
    last_cat = db.query(models.Category).order_by(models.Category.sequence_order.desc()).first()
    new_seq = (last_cat.sequence_order + 1) if last_cat else 0
    
    db_cat = models.Category(
        name=category.name,
        color=category.color,
        sequence_order=new_seq
    )
    db.add(db_cat)
    db.commit()
    db.refresh(db_cat)
    return db_cat

@router.put("/reorder")
def reorder_categories(reorder_data: schemas.CategoryReorder, db: Session = Depends(get_db)):
    # Update sequence for each ID in the list
    for idx, cat_id in enumerate(reorder_data.category_ids):
        db_cat = db.query(models.Category).get(cat_id)
        if db_cat:
            db_cat.sequence_order = idx
            db.add(db_cat)
    
    db.commit()
    return {"status": "success", "message": "Categories reordered"}

@router.delete("/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    db_cat = db.query(models.Category).get(category_id)
    if not db_cat:
        raise HTTPException(status_code=404, detail="Category not found")
        
    db.delete(db_cat)
    db.commit()
    return {"status": "success"}

@router.put("/{category_id}", response_model=schemas.Category)
def update_category(category_id: int, category: schemas.CategoryCreate, db: Session = Depends(get_db)):
    db_cat = db.query(models.Category).get(category_id)
    if not db_cat:
        raise HTTPException(status_code=404, detail="Category not found")
    
    db_cat.name = category.name
    db_cat.color = category.color
    db.commit()
    db.refresh(db_cat)
    return db_cat
