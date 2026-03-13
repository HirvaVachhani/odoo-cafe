from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from ..manager import manager
from pydantic import BaseModel
import json

router = APIRouter(
    tags=["Real-time"]
)

@router.websocket("/ws/kitchen")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep the connection alive
            data = await websocket.receive_text()
            # We don't really expect much upstream traffic from KDS via WS for now, 
            # but we can listen.
    except WebSocketDisconnect:
        manager.disconnect(websocket)

class BroadcastMessage(BaseModel):
    event: str
    data: dict

@router.post("/ws/broadcast")
async def broadcast_to_clients(msg: BroadcastMessage):
    await manager.broadcast(json.dumps(msg.dict()))
    return {"status": "broadcasted"}
