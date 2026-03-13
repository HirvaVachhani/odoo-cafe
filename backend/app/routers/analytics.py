from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from .. import models
from datetime import datetime, timedelta

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/dashboard")
def get_dashboard_stats(period: str = "7d", db: Session = Depends(get_db)):
    now = datetime.utcnow()
    # Calculate Date Range
    if period == "30d":
        start_date = now - timedelta(days=30)
    elif period == "month":
        start_date = now.replace(day=1) # Current Month
    elif period == "year":
         start_date = now.replace(month=1, day=1)
    else: # 7d check
        start_date = now - timedelta(days=7)
    
    # Common filters query
    filters = [
        models.Order.created_at >= start_date,
        models.Order.status != "cancelled",
        models.Order.status != "draft"
    ]
    
    # 1. KPI Cards
    # Total Revenue
    total_revenue = db.query(func.sum(models.Order.total_amount))\
        .filter(*filters).scalar() or 0.0
        
    # Total Orders
    total_orders = db.query(func.count(models.Order.id))\
        .filter(*filters).scalar() or 0
        
    avg_order = total_revenue / total_orders if total_orders > 0 else 0.0
    
    # 2. Sales Trend (Chart)
    # Group by Date
    trend_data = db.query(
        func.date(models.Order.created_at).label('date'),
        func.sum(models.Order.total_amount).label('total')
    ).filter(*filters)\
    .group_by(func.date(models.Order.created_at))\
    .all()
    
    # 3. Top Products
    top_products = db.query(
        models.Product.name.label('name'),
        func.sum(models.OrderItem.quantity).label('qty')
    ).join(models.OrderItem, models.OrderItem.product_id == models.Product.id)\
    .join(models.Order, models.Order.id == models.OrderItem.order_id)\
    .filter(*filters)\
    .group_by(models.Product.name)\
    .order_by(func.sum(models.OrderItem.quantity).desc())\
    .limit(5).all()
    
    # 4. Payment Splits
    payment_filters = [
        models.Payment.created_at >= start_date,
    ]
    payment_split = db.query(
        models.Payment.method.label('name'),
        func.sum(models.Payment.amount).label('value')
    ).filter(*payment_filters)\
    .group_by(models.Payment.method).all()
    
    return {
        "revenue": total_revenue,
        "orders": total_orders,
        "avg_value": avg_order,
        "trend": [{"date": str(t.date), "amount": t.total} for t in trend_data],
        "products": [{"name": t.name, "value": t.qty} for t in top_products],
        "payments": [{"name": t.name, "value": t.value} for t in payment_split]
    }
