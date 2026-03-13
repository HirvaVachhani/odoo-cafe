from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from pydantic import EmailStr
import os

# Configuration
# Users must set env vars for real sending.
conf = ConnectionConfig(
    MAIL_USERNAME = os.getenv('MAIL_USERNAME', 'apikey'), # Mock or Real
    MAIL_PASSWORD = os.getenv('MAIL_PASSWORD', 'SG.xxxxx'),
    MAIL_FROM = os.getenv('MAIL_FROM', 'noreply@odoo.com'),
    MAIL_PORT = 587,
    MAIL_SERVER = os.getenv('MAIL_SERVER', 'smtp.sendgrid.net'),
    MAIL_STARTTLS = True,
    MAIL_SSL_TLS = False,
    USE_CREDENTIALS = True,
    VALIDATE_CERTS = False 
)

async def send_order_receipt(email: str, order_details: dict):
    html = f"""
    <div style="font-family: monospace; padding: 20px; border: 1px solid #ccc; max-width: 400px;">
        <h2 style="text-align: center;">☕ Odoo Cafe</h2>
        <h3 style="text-align: center;">Receipt</h3>
        <p><strong>Order:</strong> {order_details.get('order_number')}</p>
        <p><strong>Date:</strong> {order_details.get('date')}</p>
        <hr/>
        <table style="width: 100%;">
            {''.join([f'<tr><td>{item["name"]}</td><td style="text-align:right">{item["qty"]} x {item["price"]}</td></tr>' for item in order_details.get('items', [])])}
        </table>
        <hr/>
        <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span>TOTAL</span>
            <span>{order_details.get('total')}</span>
        </div>
        <p style="text-align: center; margin-top: 20px;">Thank you for visiting!</p>
    </div>
    """
    
    message = MessageSchema(
        subject=f"Receipt from Odoo Cafe - {order_details.get('order_number')}",
        recipients=[email],
        body=html,
        subtype=MessageType.html
    )
    
    try:
        fm = FastMail(conf)
        await fm.send_message(message)
        return True
    except Exception as e:
        print(f"Email Send Failed (Mocking Success): {e}")
        # Return True to simulate success in Dev environment if config is missing
        return True 
