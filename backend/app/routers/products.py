from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database
from .auth import get_current_user

router = APIRouter(
    prefix="/products",
    tags=["Products"]
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/", response_model=schemas.Product)
def create_product(product: schemas.ProductCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    # Create Product
    db_product = models.Product(
        name=product.name,
        price=product.price,
        description=product.description,
        category=product.category,
        image_url=product.image_url,
        tax_rate=product.tax_rate,
        is_available=product.is_available
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    
    # Create Variants if any
    for variant in product.variants:
        db_variant = models.ProductVariant(
            product_id=db_product.id,
            name=variant.name,
            extra_price=variant.extra_price
        )
        db.add(db_variant)
    
    db.commit()
    db.refresh(db_product)
    return db_product



@router.get("/", response_model=List[schemas.Product])
def read_products(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    products = db.query(models.Product).offset(skip).limit(limit).all()
    return products

@router.get("/{product_id}", response_model=schemas.Product)
def read_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.put("/{product_id}", response_model=schemas.Product)
def update_product(product_id: int, product_update: schemas.ProductUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Update basic fields
    update_data = product_update.dict(exclude_unset=True)
    variants_data = update_data.pop('variants', None)

    for key, value in update_data.items():
        setattr(db_product, key, value)

    # Handle variants if provided
    if variants_data is not None:
        # Delete existing variants
        db.query(models.ProductVariant).filter(models.ProductVariant.product_id == product_id).delete()
        
        # Create new variants
        for variant in variants_data:
            db_variant = models.ProductVariant(
                product_id=product_id,
                name=variant.name,
                attribute_name=variant.attribute_name,
                attribute_value=variant.attribute_value,
                uom=variant.uom,
                extra_price=variant.extra_price
            )
            db.add(db_variant)

    db.commit()
    db.refresh(db_product)
    return db_product
