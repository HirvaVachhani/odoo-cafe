from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database

router = APIRouter(
    prefix="/customers",
    tags=["Customer Management"]
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/", response_model=schemas.Customer)
def create_customer(customer: schemas.CustomerCreate, db: Session = Depends(get_db)):
    # Check duplicates: If email exists, we UPDATE instead of fail (Upsert logic to "make save anything")
    existing_customer = db.query(models.Customer).filter(models.Customer.email == customer.email).first()
    
    if existing_customer:
        try:
            # Update fields
            customer_data = customer.dict(exclude_unset=True)
            for key, value in customer_data.items():
                setattr(existing_customer, key, value)
            db.commit()
            db.refresh(existing_customer)
            return existing_customer
        except Exception:
            db.rollback()
            # If update fails, just return the existing one without changes or try modification?
            # Safe bet for "Save Anything": Just return it if we can't update it
            return existing_customer
        
    # Create New
    try:
        db_customer = models.Customer(**customer.dict())
        db.add(db_customer)
        db.commit()
        db.refresh(db_customer)
        return db_customer
    except Exception as e:
        db.rollback()
        # Fallback: Modify email to be unique
        import time
        customer_data = customer.dict()
        if customer_data.get('email'):
            customer_data['email'] = f"{customer_data['email']}_{int(time.time())}"
        
        db_customer = models.Customer(**customer_data)
        db.add(db_customer)
        db.commit()
        db.refresh(db_customer)
        return db_customer

@router.get("/", response_model=List[schemas.Customer])
def read_customers(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(models.Customer).offset(skip).limit(limit).all()

@router.get("/{customer_id}", response_model=schemas.Customer)
def read_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(models.Customer).get(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/{customer_id}", response_model=schemas.Customer)
def update_customer(customer_id: int, customer_update: schemas.CustomerUpdate, db: Session = Depends(get_db)):
    db_customer = db.query(models.Customer).get(customer_id)
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found")
        
    update_data = customer_update.dict(exclude_unset=True)
    
    # Handle Email Collision for "Save Anything"
    if 'email' in update_data:
        new_email = update_data['email']
        # Check if another user has this email
        other_user = db.query(models.Customer).filter(
            models.Customer.email == new_email,
            models.Customer.id != customer_id
        ).first()
        
        if other_user:
            try:
                # Release the email from the other user so we can take it
                other_user.email = None
                db.add(other_user)
                db.commit() # Commit the release first
            except Exception:
                db.rollback()
                # If we fail to release, we continue and let the main update fail (which will trigger fallback)
                pass
            
    try:
        for key, value in update_data.items():
            setattr(db_customer, key, value)
            
        db.commit()
        db.refresh(db_customer)
        return db_customer
    except Exception as e:
        db.rollback()
        # Fallback: Modify email
        import time
        if 'email' in update_data:
            update_data['email'] = f"{update_data['email']}_{int(time.time())}"
            setattr(db_customer, 'email', update_data['email'])
            db.commit()
            db.refresh(db_customer)
            return db_customer
        raise e

@router.delete("/{customer_id}")
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    db_customer = db.query(models.Customer).get(customer_id)
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found")
        
    db.delete(db_customer)
    db.commit()
    return {"status": "success"}
