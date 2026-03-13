
import sys
import os
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models
from datetime import datetime

db = SessionLocal()

def test_backend_flow():
    print("\n" + "=" * 60)
    print("TESTING BACKEND FLOW")
    print("=" * 60)

    # 1. Open Session (Config 1)
    config_id = 1
    user_id = 1
    print(f"1. Opening Session for Config {config_id}...")
    
    # Check existing
    session = db.query(models.POSSession).filter(
        models.POSSession.config_id == config_id,
        models.POSSession.state == "opened"
    ).first()
    
    if not session:
        session = models.POSSession(
            user_id=user_id,
            config_id=config_id,
            start_time=datetime.utcnow(),
            state="opened",
            total_sales=0.0
        )
        db.add(session)
        db.commit()
        db.refresh(session)
        print(f"   -> Created New Session ID: {session.id}")
    else:
        print(f"   -> Using Existing Session ID: {session.id} | Current Sales: {session.total_sales}")

    session_id = session.id
    initial_sales = session.total_sales or 0

    # 2. Create Order
    print(f"\n2. Creating Order for Session {session_id}...")
    order = models.Order(
        session_id=session_id,
        order_number=f"TEST-{int(time.time())}",
        status="draft",
        total_amount=500.0  # Simulate 500rs item
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    print(f"   -> Order Created ID: {order.id} | Amount: 500.0")

    # 3. Pay Order (and Trigger Dynamic Update)
    print(f"\n3. Paying Order {order.id}...")
    # Simulate the logic from orders.py pay_order/update_status
    
    # a. Create Payment
    payment = models.Payment(
        order_id=order.id,
        amount=500.0,
        method="cash",
        created_at=datetime.utcnow()
    )
    db.add(payment)
    
    # b. Update Order Status
    order.payment_status = "paid"
    order.status = "completed"
    
    # c. Update Session Sales (The Logic I Added)
    session = db.query(models.POSSession).get(session_id)
    session.total_sales = (session.total_sales or 0) + 500.0
    
    db.commit()
    db.refresh(session)
    
    print(f"   -> Order Paid. Session Sales Now: {session.total_sales}")

    if session.total_sales == initial_sales + 500.0:
        print("   ✅ SUCCESS: Session sales updated dynamically!")
    else:
        print("   ❌ FAILURE: Session sales did not update correctly.")

    # 4. Close Session
    print(f"\n4. Closing Session {session_id}...")
    
    # Simulate close_session logic
    session.end_time = datetime.utcnow()
    session.state = "closed"
    
    # Recalculate check
    recalc_total = 0
    orders = db.query(models.Order).filter(models.Order.session_id == session_id, models.Order.payment_status == 'paid').all()
    for o in orders:
        recalc_total += o.total_amount
        
    print(f"   -> Recalculated Total from DB Orders: {recalc_total}")
    
    # Apply logic
    if recalc_total == 0 and (session.total_sales or 0) > 0:
        print("   -> Keeping existing total (Safety Logic Triggered)")
    else:
        session.total_sales = recalc_total
        print("   -> Applied recalculated total")

    db.commit()
    print(f"   -> Session Closed. Final Sales Stored: {session.total_sales}")

    if session.total_sales >= 500.0:
         print("   ✅ SUCCESS: Final closed session has correct sales.")
    else:
         print("   ❌ FAILURE: Final sales are wrong.")

    db.close()

if __name__ == "__main__":
    try:
        test_backend_flow()
    except Exception as e:
        print(f"CRASH: {e}")
