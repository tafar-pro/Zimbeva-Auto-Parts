
from pydantic import BaseModel, Field
from typing import Optional
from uuid import UUID
from decimal import Decimal


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    sku: str = Field(min_length=2, max_length=80)
    category_id: Optional[UUID] = None

    brand: Optional[str] = None
    description: Optional[str] = None
    slug: Optional[str] = None

    price: Decimal = Field(ge=0)
    cost_price: Optional[Decimal] = Field(default=None, ge=0)

    currency: str = Field(default="USD", min_length=3, max_length=3)

    stock_quantity: int = Field(default=0, ge=0)
    reorder_level: int = Field(default=5, ge=0)

    image_url: Optional[str] = None
    is_featured: bool = False
    is_active: bool = True


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    sku: Optional[str] = Field(default=None, min_length=2, max_length=80)
    category_id: Optional[UUID] = None

    brand: Optional[str] = None
    description: Optional[str] = None
    slug: Optional[str] = None

    price: Optional[Decimal] = Field(default=None, ge=0)
    cost_price: Optional[Decimal] = Field(default=None, ge=0)

    currency: Optional[str] = Field(default=None, min_length=3, max_length=3)

    stock_quantity: Optional[int] = Field(default=None, ge=0)
    reorder_level: Optional[int] = Field(default=None, ge=0)

    image_url: Optional[str] = None
    is_featured: Optional[bool] = None
    is_active: Optional[bool] = None
