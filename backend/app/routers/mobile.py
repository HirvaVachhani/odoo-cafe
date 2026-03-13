from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from .. import models, database
import shutil, os, uuid
import json

router = APIRouter(prefix="/mobile", tags=["Mobile Order"])

def get_db():
    db = database.SessionLocal()
    try: yield db
    finally: db.close()

@router.get("/config")
def get_mobile_config(db: Session = Depends(get_db)):
    config = db.query(models.MobileConfig).first()
    if not config:
        config = models.MobileConfig()
        db.add(config)
        db.commit()
        db.refresh(config)
        
    # Return as dict and parse bg_images
    return {
        "id": config.id,
        "self_ordering_enabled": config.self_ordering_enabled,
        "mode": config.mode,
        "bg_color": config.bg_color,
        "bg_images": json.loads(config.bg_images) if config.bg_images else [],
        "pay_at_counter": config.pay_at_counter
    }

@router.put("/config")
def update_mobile_config(data: dict, db: Session = Depends(get_db)):
    config = db.query(models.MobileConfig).first()
    if not config:
        config = models.MobileConfig()
        db.add(config)
    
    if 'self_ordering_enabled' in data: config.self_ordering_enabled = data['self_ordering_enabled']
    if 'mode' in data: config.mode = data['mode']
    if 'bg_color' in data: config.bg_color = data['bg_color']
    if 'bg_images' in data: 
        config.bg_images = json.dumps(data['bg_images'])
             
    db.commit()
    db.refresh(config)
    return config

@router.post("/upload")
async def upload_bg_image(file: UploadFile = File(...)):
    # Save to static folder
    upload_dir = "static/uploads"
    os.makedirs(upload_dir, exist_ok=True)
    
    filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(upload_dir, filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Construct full URL (assuming localhost or relative)
    return {"url": f"http://localhost:8000/static/uploads/{filename}"}

@router.get("/tables")
def get_tables_with_tokens(db: Session = Depends(get_db)):
    return db.query(models.Table).filter(models.Table.active == True).all()

# Public Endpoints for Mobile App
@router.get("/token/{token}")
def get_table_session(token: str, db: Session = Depends(get_db)):
    table = db.query(models.Table).filter(models.Table.token == token).first()
    if not table:
        raise HTTPException(status_code=404, detail="Invalid QR Token")
        
    config = db.query(models.MobileConfig).first()
    
    return {
        "table": {"id": table.id, "number": table.table_number, "floor_id": table.floor_id},
        "config": {
            "mode": config.mode,
            "self_ordering_enabled": config.self_ordering_enabled,
            "bg_color": config.bg_color,
            "bg_images": json.loads(config.bg_images) if config.bg_images else []
        }
    }

@router.post("/order")
def create_mobile_order(order_data: dict, db: Session = Depends(get_db)):
    token = order_data.get('token')
    items = order_data.get('items', [])
    
    # Validate Table
    table = db.query(models.Table).filter(models.Table.token == token).first()
    if not table:
        raise HTTPException(status_code=404, detail="Invalid Table Token")
        
    config = db.query(models.MobileConfig).first()
    if not config:
        raise HTTPException(status_code=400, detail="Mobile ordering not configured")
        
    # Find active session
    session = db.query(models.POSSession).filter(
        models.POSSession.config_id == config.config_id,
        models.POSSession.state == 'opened'
    ).first()
    
    if not session:
        raise HTTPException(status_code=400, detail="Store is currently closed (No active session)")
        
    # Create Order
    new_order = models.Order(
        session_id=session.id,
        table_id=table.id,
        order_number=f"M-{uuid.uuid4().hex[:6].upper()}",
        status=models.OrderStatus.CONFIRMED if config.pay_at_counter else models.OrderStatus.DRAFT,
        payment_status=models.PaymentStatus.PENDING,
        total_amount=0
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    
    total = 0
    # Add Items
    for item in items:
        product = db.query(models.Product).filter(models.Product.id == item['product_id']).first()
        if not product: continue
        
        variant_id = item.get('variant_id')
        price = product.price # Base price
        
        if variant_id:
             variant = db.query(models.ProductVariant).filter(models.ProductVariant.id == variant_id).first()
             if variant:
                 price += variant.extra_price
        
        order_item = models.OrderItem(
            order_id=new_order.id,
            product_id=product.id,
            variant_id=variant_id,
            quantity=item['quantity'],
            price_at_time=price,
            state=models.OrderItemState.TO_COOK 
        )
        db.add(order_item)
        total += price * item['quantity']
        
    new_order.total_amount = total
    db.commit()
    db.refresh(new_order)
    
    return {"order_id": new_order.id, "order_number": new_order.order_number, "status": new_order.status}

@router.get("/order/{order_id}")
def get_order_status(order_id: int, db: Session = Depends(get_db)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order: raise HTTPException(status_code=404, detail="Not found")
    
    return {
        "id": order.id,
        "status": order.status,
        "total": order.total_amount,
        "items": [
            {"name": i.product.name, "quantity": i.quantity, "state": i.state} for i in order.items
        ]
    }
