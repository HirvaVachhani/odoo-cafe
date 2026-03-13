from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session, joinedload
from typing import List
from .. import models, schemas, database
from ..manager import manager
from .auth import get_current_user
import json
from datetime import datetime
from ..emails import send_order_receipt
from pydantic import BaseModel, EmailStr

class EmailRequest(BaseModel):
    email: EmailStr

router = APIRouter(
    prefix="/orders",
    tags=["Order Management"]
)

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Helper to serialize order for WebSocket
def serialize_order(order):
    items = []
    for item in order.items:
        items.append({
            "product_name": item.product.name,
            "variant_name": item.variant.name if item.variant else None,
            "quantity": item.quantity,
            "state": item.state
        })
    return json.dumps({
        "event": "new_order" if order.status == "confirmed" else "update_order",
        "order_id": order.id,
        "order_number": order.order_number,
        "customer_name": order.customer.name if order.customer else "Guest",
        "table": order.table.table_number if order.table else "Unknown",
        "items": items,
        "status": order.status
    })

@router.get("/", response_model=List[schemas.Order])
def read_orders(status: str = None, config_id: int = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    query = db.query(models.Order)
    
    if status:
        query = query.filter(models.Order.status == status)
        
    if config_id:
        query = query.join(models.POSSession).filter(models.POSSession.config_id == config_id)

    # Eager load items and products
    orders = query.options(
        joinedload(models.Order.items).joinedload(models.OrderItem.product),
        joinedload(models.Order.items).joinedload(models.OrderItem.variant),
        joinedload(models.Order.table),
        joinedload(models.Order.payments),
        joinedload(models.Order.customer)
    ).offset(skip).limit(limit).all()
    return orders

@router.post("/", response_model=schemas.Order)
async def create_order(order_in: schemas.OrderCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    # Create Order
    # Generate unique order number (simple timestamp based for now)
    order_number = f"ORD-{int(datetime.utcnow().timestamp())}"
    
    db_order = models.Order(
        session_id=order_in.session_id,
        table_id=order_in.table_id,
        customer_id=order_in.customer_id,
        order_number=order_number,
        status="draft" # Starts as draft
    )
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    
    total_amount = 0.0
    
    print(f"DEBUG: creating order with items: {order_in.items}")
    
    for item in order_in.items:
        product = db.query(models.Product).get(item.product_id)
        if not product:
            print(f"ERROR: Product {item.product_id} not found!")
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        
        variant_price = 0.0
        if item.variant_id:
            variant = db.query(models.ProductVariant).get(item.variant_id)
            if variant:
                variant_price = variant.extra_price
        
        price = product.price + variant_price
        total_amount += price * item.quantity
        
        db_item = models.OrderItem(
            order_id=db_order.id,
            product_id=item.product_id,
            variant_id=item.variant_id,
            quantity=item.quantity,
            price_at_time=price,
            state="to_cook"
        )
        db.add(db_item)
        
    db_order.total_amount = total_amount
    db.commit()
    db.refresh(db_order)
    
    return db_order

@router.post("/{order_id}/confirm", response_model=schemas.Order)
async def confirm_order(order_id: int, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    order = db.query(models.Order).get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    order.status = "confirmed"
    db.commit()
    db.refresh(order)
    
    # Broadcast to Kitchen
    # We need to eagerly load items for serialization
    message = serialize_order(order)
    await manager.broadcast(message)
    
    return order



@router.post("/{order_id}/pay", response_model=schemas.Payment)
async def pay_order(order_id: int, payment_in: schemas.PaymentCreate, db: Session = Depends(get_db)):
    order = db.query(models.Order).get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    db_payment = models.Payment(
        order_id=order_id,
        amount=payment_in.amount,
        method=payment_in.method,
        transaction_id=payment_in.transaction_id,
        created_at=datetime.utcnow()
    )
    db.add(db_payment)
    
    # Check if fully paid
    paid_amount = sum(p.amount for p in order.payments) + payment_in.amount
    if paid_amount >= order.total_amount:
        order.payment_status = "paid"
        order.status = "completed"
        # Update Customer Total Sales
        if order.customer_id:
            customer = db.query(models.Customer).get(order.customer_id)
            if customer:
                customer.total_sales += order.total_amount
        
        # Update Session Total Sales (Dynamic)
        if order.session_id:
            session = db.query(models.POSSession).get(order.session_id)
            if session:
                session.total_sales = (session.total_sales or 0) + order.total_amount
        
    db.commit()
    db.refresh(db_payment)
    
    # Broadcast update
    message = serialize_order(order)
    await manager.broadcast(message)
    
    return db_payment

@router.put("/{order_id}/items/{item_id}/status")
async def update_item_status(order_id: int, item_id: int, status: str, db: Session = Depends(get_db)):
    item = db.query(models.OrderItem).filter(models.OrderItem.id == item_id, models.OrderItem.order_id == order_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item.state = status
    db.commit()
    
    # Broadcast update back to POS and Customer Views
    order = db.query(models.Order).get(order_id)
    message = serialize_order(order)
    await manager.broadcast(message)
    
    return {"status": "updated"}

@router.patch("/{order_id}/status", response_model=schemas.Order)
async def update_order_status(order_id: int, status_update: schemas.OrderUpdate, db: Session = Depends(get_db)):
    order = db.query(models.Order).get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if status_update.status:
        order.status = status_update.status
    
    if status_update.payment_status:
        order.payment_status = status_update.payment_status
        
        # Auto-create payment record when marking as paid
        if status_update.payment_status == "paid" and order.status == "completed":
            # Check if payment already exists
            existing_payment = db.query(models.Payment).filter(models.Payment.order_id == order_id).first()
            if not existing_payment:
                # Create payment record with full amount
                # Use payment_method from request or default to cash
                payment_method = status_update.payment_method if status_update.payment_method else "cash"
                payment = models.Payment(
                    order_id=order_id,
                    amount=order.total_amount,
                    method=payment_method,
                    created_at=datetime.utcnow()
                )
                db.add(payment)
                
                # Update Customer Total Sales
                if order.customer_id:
                     customer = db.query(models.Customer).get(order.customer_id)
                     if customer:
                         customer.total_sales += order.total_amount
                
                # Update Session Total Sales (Dynamic)
                if order.session_id:
                    session = db.query(models.POSSession).get(order.session_id)
                    if session:
                        session.total_sales = (session.total_sales or 0) + order.total_amount
        
    db.commit()
    db.refresh(order)
    
    # Broadcast update
    message = serialize_order(order)
    await manager.broadcast(message)

    return order

@router.post("/{order_id}/email_receipt")
async def email_receipt(order_id: int, request: EmailRequest, db: Session = Depends(get_db)):
    order = db.query(models.Order).get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    items_data = []
    for item in order.items:
        # Fallback price logic if price_at_time missing
        price = item.price_at_time if item.price_at_time is not None else (item.product.price if item.product else 0)
        items_data.append({
            "name": item.product.name if item.product else "Unknown",
            "qty": item.quantity,
            "price": f"₹{price}"
        })
        
    order_details = {
        "order_number": order.order_number,
        "date": order.created_at.strftime("%Y-%m-%d %H:%M"),
        "total": f"₹{order.total_amount}",
        "items": items_data
    }
    
    await send_order_receipt(request.email, order_details)
    return {"message": "Email sent successfully"}

@router.delete("/{order_id}")
def delete_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(models.Order).get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Optional: Check if order can be deleted (e.g. not paid)
    # For now, allow deleting any for flexibility
    
    # Delete related items first (cascade usually handles this but safety first)
    db.query(models.OrderItem).filter(models.OrderItem.order_id == order_id).delete()
    db.query(models.Payment).filter(models.Payment.order_id == order_id).delete()
    
    db.delete(order)
    db.commit()
    return {"message": "Order deleted successfully"}
