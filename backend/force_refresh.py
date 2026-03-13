
import requests
import time

API_URL = "http://localhost:8000"

def force_refresh():
    try:
        print("Force refreshing frontend...")
        
        # 1. Get floors
        floors = requests.get(f"{API_URL}/floors/").json()
        if not floors:
            print("No floors found. Cannot trigger update.")
            return

        floor_id = floors[0]['id']
        
        # 2. Add dummy table to trigger 'tables_updated' event
        print("Sending update signal...")
        res = requests.post(f"{API_URL}/floors/{floor_id}/tables", json={
            "table_number": "SYNC-SIGNAL",
            "seats": 0,
            "floor_id": floor_id
        })
        
        # 3. Remove dummy table
        if res.status_code == 200:
            table_id = res.json()['id']
            requests.delete(f"{API_URL}/floors/tables/{table_id}")
            print("✅ Refresh signal sent successfully!")
        else:
            print(f"Failed to trigger update: {res.text}")

    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    force_refresh()
