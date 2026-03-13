import sys
import os
sys.path.append(os.getcwd())

from app.database import SessionLocal
from app import models

def seed():
    db = SessionLocal()
    
    # 1. Provide a target POS Config ID.
    # The user screenshot shows POS 3.
    target_pos_id = 3
    
    pos = db.query(models.POSConfig).filter(models.POSConfig.id == target_pos_id).first()
    
    # Fallback: If POS 3 doesn't exist, use the FIRST existing one, or Create one.
    if not pos:
        print(f"POS {target_pos_id} not found.")
        first_pos = db.query(models.POSConfig).first()
        if first_pos:
            print(f"Using first available POS: ID {first_pos.id} ({first_pos.name})")
            pos = first_pos
        else:
            print("No POS configs found. Creating default...")
            pos = models.POSConfig(name="Odoo Cafe - POS 1")
            db.add(pos)
            db.commit()
            db.refresh(pos)
            print(f"Created POS ID {pos.id}")

    print(f"Assigning Floors to POS: {pos.name} (ID: {pos.id})")

    # 2. Create Floors
    # Main Hall
    main_hall = models.Floor(name="Main Hall")
    # Check if already exists to avoid duplicates?
    existing = db.query(models.Floor).filter(models.Floor.name == "Main Hall").first()
    if existing:
        main_hall = existing
        print("Using existing Main Hall floor.")
    else:
        db.add(main_hall)
        db.commit()
        db.refresh(main_hall)
        print("Created Main Hall.")

    if pos not in main_hall.pos_configs:
        main_hall.pos_configs.append(pos)
        db.commit()
        print("Assigned Main Hall to POS.")

    # Tables 1-5
    for i in range(1, 6):
        t_num = str(i)
        t = db.query(models.Table).filter(models.Table.floor_id == main_hall.id, models.Table.table_number == t_num).first()
        if not t:
            t = models.Table(table_number=t_num, seats=4, floor_id=main_hall.id)
            db.add(t)
            print(f"Added Table {t_num}")
    
    # Patio
    patio = models.Floor(name="Patio")
    existing_patio = db.query(models.Floor).filter(models.Floor.name == "Patio").first()
    if existing_patio:
        patio = existing_patio
        print("Using existing Patio floor.")
    else:
        db.add(patio)
        db.commit()
        db.refresh(patio)
        print("Created Patio.")

    if pos not in patio.pos_configs:
        patio.pos_configs.append(pos)
        db.commit()
        print("Assigned Patio to POS.")

    # Tables 6-7
    for i in range(6, 8):
        t_num = str(i)
        t = db.query(models.Table).filter(models.Table.floor_id == patio.id, models.Table.table_number == t_num).first()
        if not t:
            t = models.Table(table_number=t_num, seats=2, floor_id=patio.id)
            db.add(t)
            print(f"Added Table {t_num}")

    db.commit()
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    seed()
