
import asyncio
import websockets
import json
import requests
import threading
import time

API_URL = "http://localhost:8000"
WS_URL = "ws://localhost:8000/ws/kitchen"

async def listen():
    print(f"Connecting to {WS_URL}...")
    async with websockets.connect(WS_URL) as websocket:
        print("Connected! Listening for messages...")
        try:
            while True:
                message = await websocket.recv()
                print(f"RECEIVED WS MESSAGE: {message}")
                return # Exit on first message for test
        except Exception as e:
            print(f"WS Error: {e}")

def trigger_update():
    time.sleep(2) # Wait for WS connection
    print("Triggering Table Update via API...")
    # Find a floor first
    try:
        floors = requests.get(f"{API_URL}/floors/").json()
        if not floors:
            print("No floors found to test.")
            return

        floor_id = floors[0]['id']
        print(f"Adding dummy table to Floor {floor_id}...")
        
        res = requests.post(f"{API_URL}/floors/{floor_id}/tables", json={
            "table_number": "TEST-SYNC",
            "seats": 2,
            "floor_id": floor_id
        })
        print(f"API Response: {res.status_code}")
        
        # Cleanup
        if res.status_code == 200:
            table_id = res.json()['id']
            requests.delete(f"{API_URL}/floors/tables/{table_id}")
            
    except Exception as e:
        print(f"API Trigger Error: {e}")

def run_test():
    # Start listener in background
    loop = asyncio.new_event_loop()
    t = threading.Thread(target=trigger_update)
    t.start()
    
    # Run WS listener
    loop.run_until_complete(listen())
    t.join()

if __name__ == "__main__":
    # Install websockets if missing: pip install websockets
    # Assuming environment has it or we can use basic logic
    try:
        run_test()
    except ImportError:
        print("Please install 'websockets' to run this test: pip install websockets")
