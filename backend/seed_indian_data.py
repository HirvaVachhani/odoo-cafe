
"""
Seed realistic Indian customer data and historical sales trends with specific spikes
"""
import sys
import os
import random
from datetime import datetime, timedelta
import faker

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app import models

# Initialize Faker with Indian locale
fake = faker.Faker('en_IN')

db = SessionLocal()

INDIAN_NAMES = [
    "Rajesh Kumar", "Amit Patel", "Priya Singh", "Anjali Sharma", "Vikram Malhotra",
    "Suresh Reddy", "Neha Gupta", "Rohan Mehta", "Sanjay Joshi", "Kavita Iyer",
    "Rahul Verma", "Deepak Chopra", "Sneha Rao", "Arjun Nair", "Meera Krishnan",
    "Karthik Venkatesh", "Pooja Deshmukh", "Aditya Roy", "Ishaan Kapoor", "Divya Agarwal"
]

def create_indian_customers(count=20):
    print(f"Creating {count} Indian customers...")
    customers = []
    
    for _ in range(count):
        name = random.choice(INDIAN_NAMES) + f" {random.randint(1, 100)}" # Ensure uniqueness
        email = f"{name.lower().replace(' ', '.')}{random.randint(100,999)}@gmail.com"
        
        customer = models.Customer(
            name=name.split(" ")[0] + " " + name.split(" ")[1], # Clean name
            email=email,
            phone=fake.phone_number(),
            city=fake.city(),
            state=fake.state(),
            total_sales=0.0
        )
        db.add(customer)
        customers.append(customer)
    
    db.commit()
    print(f"✅ Created {len(customers)} customers.")
    return customers

def create_sales_history(customers, days=30):
    print(f"Generating sales history for last {days} days...")
    
    products = db.query(models.Product).all()
    if not products:
        print("❌ No products found! Run product seeding first.")
        return

    # Configuration for the "Spike"
    today = datetime.utcnow()
    spike_date = today - timedelta(days=3) # Spike 3 days ago
    
    total_orders = 0
    total_revenue = 0.0

    for day_offset in range(days):
        current_date_base = today - timedelta(days=day_offset)
        
        # Determine daily volume
        is_spike_day = (current_date_base.date() == spike_date.date())
        is_weekend = (current_date_base.weekday() >= 5)
        
        if is_spike_day:
            num_orders = random.randint(35, 50) # The Spike!
            print(f"  ⚡ Generating SPIKE for {current_date_base.date()} ({num_orders} orders)")
        elif is_weekend:
            num_orders = random.randint(15, 25) # Weekend traffic
        else:
            num_orders = random.randint(5, 12) # Normal weekday
            
        for _ in range(num_orders):
            # Randomize time within operation hours (10 AM - 10 PM)
            order_time = current_date_base.replace(
                hour=random.randint(10, 21),
                minute=random.randint(0, 59),
                second=random.randint(0, 59)
            )
            
            customer = random.choice(customers) if random.random() > 0.3 else None # 70% registered customers
            
            # Create Order
            order = models.Order(
                customer_id=customer.id if customer else None,
                order_number=f"ORD-{order_time.strftime('%Y%m%d')}-{random.randint(1000, 9999)}",
                status="completed", # Completed history
                payment_status="paid",
                total_amount=0.0,
                created_at=order_time
            )
            db.add(order)
            db.flush() # Get ID
            
            # Add Items
            num_items = random.randint(1, 5)
            order_total = 0.0
            
            for _ in range(num_items):
                prod = random.choice(products)
                qty = random.randint(1, 2)
                
                item = models.OrderItem(
                    order_id=order.id,
                    product_id=prod.id,
                    quantity=qty,
                    price_at_time=prod.price,
                    state="served"
                )
                db.add(item)
                order_total += (prod.price * qty)
            
            # Finalize Order
            order.total_amount = order_total
            if customer:
                customer.total_sales += order_total
                
            # Create Payment
            payment_method = random.choice(["upi", "card", "cash"])
            # UPI is popular in India
            if random.random() > 0.4: 
                payment_method = "upi"
                
            payment = models.Payment(
                order_id=order.id,
                amount=order_total,
                method=payment_method,
                transaction_id=f"TXN_{random.randint(100000, 999999)}",
                created_at=order_time
            )
            db.add(payment)
            
            total_orders += 1
            total_revenue += order_total

    db.commit()
    print("=" * 60)
    print(f"✅ Generated {total_orders} orders with total revenue ₹{total_revenue:,.2f}")
    print(f"📅 Data spans from {(today - timedelta(days=days)).date()} to {today.date()}")
    print("=" * 60)

def main():
    try:
        # 1. Create Customers
        customers = create_indian_customers(25)
        
        # 2. Generate Sales
        create_sales_history(customers)
        
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
