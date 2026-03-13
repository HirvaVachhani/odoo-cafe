import sqlite3

conn = sqlite3.connect("pos.db")
cursor = conn.cursor()

try:
    cursor.execute("ALTER TABLE users ADD COLUMN email VARCHAR")
    print("Added email column")
except Exception as e:
    print(f"Email column error (maybe exists): {e}")

try:
    cursor.execute("ALTER TABLE users ADD COLUMN name VARCHAR")
    print("Added name column")
except Exception as e:
    print(f"Name column error (maybe exists): {e}")

conn.commit()
conn.close()
