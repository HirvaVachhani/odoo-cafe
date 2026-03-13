from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from .models import UserRole, OrderStatus, PaymentStatus, OrderItemState, PaymentMethod

# User Schemas
class UserBase(BaseModel):
    username: str
    email: Optional[str] = None
    name: Optional[str] = None
    role: UserRole = UserRole.ADMIN

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    is_active: bool

    class Config:
        orm_mode = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# Product Variant Schemas
class ProductVariantBase(BaseModel):
    name: str # specific specific name e.g. "Pack of 6"
    attribute_name: Optional[str] = None
    attribute_value: Optional[str] = None
    uom: Optional[str] = None
    extra_price: float = 0.0

class ProductVariantCreate(ProductVariantBase):
    pass

class ProductVariant(ProductVariantBase):
    id: int
    product_id: int

    class Config:
        orm_mode = True

# Product Schemas
class ProductBase(BaseModel):
    name: str
    price: float
    description: Optional[str] = None
    category: str
    image_url: Optional[str] = None
    tax_rate: float = 0.0
    uom: str = "Unit"
    is_available: bool = True

class ProductCreate(ProductBase):
    variants: List[ProductVariantCreate] = []

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    description: Optional[str] = None
    category: Optional[str] = None
    image_url: Optional[str] = None
    tax_rate: Optional[float] = None
    uom: Optional[str] = None
    is_available: Optional[bool] = None
    variants: Optional[List[ProductVariantCreate]] = None

class Product(ProductBase):
    id: int
    variants: List[ProductVariant] = []

    class Config:
        orm_mode = True

# Floor & Table Schemas
class POSConfigSummary(BaseModel):
    id: int
    name: str
    class Config:
        orm_mode = True

class TableBase(BaseModel):
    table_number: Optional[str] = "Unknown"
    seats: Optional[int] = 0
    active: bool = True
    is_booked: bool = False
    image_url: Optional[str] = None

class TableCreate(TableBase):
    floor_id: int

class TableUpdate(BaseModel):
    table_number: Optional[str] = None
    seats: Optional[int] = None
    active: Optional[bool] = None
    is_booked: Optional[bool] = None
    image_url: Optional[str] = None

class Table(TableBase):
    id: int
    floor_id: int

    class Config:
        orm_mode = True

class FloorBase(BaseModel):
    name: str

class FloorCreate(FloorBase):
    pos_config_ids: List[int] = []

class FloorUpdate(BaseModel):
    name: Optional[str] = None
    pos_config_ids: Optional[List[int]] = None

class Floor(FloorBase):
    id: int
    tables: List[Table] = []
    pos_configs: List[POSConfigSummary] = []
    
    class Config:
        orm_mode = True

# POS Session Schemas
class POSSessionBase(BaseModel):
    user_id: int
    config_id: int = 1
    start_time: datetime = datetime.utcnow() # Default factory in field if needed, but simple assignment ok here for base
    state: str = "opened"
    total_sales: float = 0.0

class POSSessionCreate(BaseModel):
    user_id: int
    config_id: int = 1

class POSSession(POSSessionBase):
    id: int
    end_time: Optional[datetime] = None

    class Config:
        orm_mode = True

# Order Item Schemas
class OrderItemBase(BaseModel):
    product_id: int
    variant_id: Optional[int] = None
    quantity: int = 1

class OrderItemCreate(OrderItemBase):
    pass

class OrderItem(OrderItemBase):
    id: int
    order_id: int
    price_at_time: float
    state: OrderItemState
    
    product: Optional[Product] = None
    variant: Optional[ProductVariant] = None
    
    class Config:
        orm_mode = True

# Payment Schemas
class PaymentBase(BaseModel):
    amount: Optional[float] = 0.0
    method: Optional[PaymentMethod] = PaymentMethod.CASH
    transaction_id: Optional[str] = None

class PaymentCreate(PaymentBase):
    pass

class Payment(PaymentBase):
    id: int
    order_id: int
    created_at: datetime

    class Config:
        orm_mode = True

# Order Schemas
class OrderBase(BaseModel):
    session_id: Optional[int] = None
    table_id: Optional[int] = None
    customer_id: Optional[int] = None

class OrderCreate(OrderBase):
    items: List[OrderItemCreate] = []

class OrderUpdate(BaseModel):
    status: Optional[OrderStatus] = None
    payment_status: Optional[PaymentStatus] = None
    payment_method: Optional[PaymentMethod] = None

class Order(OrderBase):
    id: int
    order_number: str
    status: OrderStatus
    payment_status: PaymentStatus
    total_amount: float
    created_at: datetime
    items: List[OrderItem] = []
    payments: List[Payment] = []
    table: Optional[Table] = None
    customer: Optional[Customer] = None


    class Config:
        orm_mode = True

# Customer Schemas
class CustomerBase(BaseModel):
    name: Optional[str] = "Guest"
    email: Optional[str] = None
    phone: Optional[str] = None
    street1: Optional[str] = None
    street2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: str = "India"
    zip_code: Optional[str] = None

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    street1: Optional[str] = None
    street2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    zip_code: Optional[str] = None

class Customer(CustomerBase):
    id: int
    total_sales: Optional[float] = 0.0
    created_at: Optional[datetime] = None

    class Config:
        orm_mode = True

# Category Schemas
class CategoryBase(BaseModel):
    name: str
    color: str = "bg-gray-500"
    sequence_order: int = 0

class CategoryCreate(CategoryBase):
    pass

class Category(CategoryBase):
    id: int

    class Config:
        orm_mode = True

class CategoryReorder(BaseModel):
    category_ids: List[int]

# POS Config Schemas
class POSConfigBase(BaseModel):
    name: str
    cash_enabled: bool = True
    digital_enabled: bool = True
    upi_enabled: bool = False
    upi_id: Optional[str] = None

class POSConfigCreate(POSConfigBase):
    pass

class POSConfigUpdate(BaseModel):
    name: Optional[str] = None
    cash_enabled: Optional[bool] = None
    digital_enabled: Optional[bool] = None
    upi_enabled: Optional[bool] = None
    upi_id: Optional[str] = None

class POSConfig(POSConfigBase):
    id: int
    created_at: datetime

    class Config:
        orm_mode = True

