from app import models, database

def fix_floors():
    print("Dropping Tables and Floors...")
    try:
        models.floor_pos_association.drop(database.engine)
    except Exception as e:
        print(f"Association table didn't exist or couldn't drop: {e}")
    
    try:
        models.Table.__table__.drop(database.engine)
    except Exception as e:
        print(f"Tables drop failed: {e}")

    try:
        models.Floor.__table__.drop(database.engine)
    except Exception as e:
        print(f"Floors drop failed: {e}")

    print("Creating all tables...")
    database.Base.metadata.create_all(database.engine)
    print("Done.")

if __name__ == "__main__":
    fix_floors()
