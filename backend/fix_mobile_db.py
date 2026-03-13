import sqlite3
import uuid

conn = sqlite3.connect("pos.db")
cursor = conn.cursor()

# 1. Create mobile_configs table
# SQLite doesn't support generic CREATE TABLE nicely if fields missing? simpler to just create if not exists
try:
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS mobile_configs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        config_id INTEGER DEFAULT 1,
        self_ordering_enabled BOOLEAN DEFAULT 0,
        mode VARCHAR DEFAULT 'menu',
        bg_color VARCHAR DEFAULT '#121212',
        bg_images VARCHAR,
        pay_at_counter BOOLEAN DEFAULT 1,
        FOREIGN KEY(config_id) REFERENCES pos_configs(id)
    )
    """)
    print("Created mobile_configs table")
except Exception as e:
    print(f"Table error: {e}")

# 2. Add token column to tables
try:
    cursor.execute("ALTER TABLE tables ADD COLUMN token VARCHAR")
    cursor.execute("CREATE UNIQUE INDEX ix_tables_token ON tables (token)")
    print("Added token column to tables")
except Exception as e:
    print(f"Token column error: {e}")

# 3. Generate tokens for existing tables
cursor.execute("SELECT id FROM tables WHERE token IS NULL")
rows = cursor.fetchall()
count = 0
for row in rows:
    token = str(uuid.uuid4())[:8] # Short token
    cursor.execute("UPDATE tables SET token = ? WHERE id = ?", (token, row[0]))
    count += 1

print(f"Updated {count} tables with tokens")

# 4. Insert default config if empty
cursor.execute("SELECT count(*) FROM mobile_configs")
if cursor.fetchone()[0] == 0:
    cursor.execute("INSERT INTO mobile_configs (config_id) VALUES (1)")
    print("Inserted default mobile config")

conn.commit()
conn.close()
