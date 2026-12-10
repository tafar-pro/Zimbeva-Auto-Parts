
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    UploadFile,
    File,
    status
)

from typing import Optional
from uuid import UUID, uuid4
from datetime import datetime, timezone

from app.database.supabase import supabase
from app.dependencies.auth import get_current_admin
from app.schemas.product import ProductCreate, ProductUpdate


router = APIRouter(
    prefix="/products",
    tags=["Products"]
)


# ==================================================
# HELPER: SEARCH FILTER
# ==================================================

def clean_search_term(value: str) -> str:
    return (
        value.replace("%", "")
        .replace(",", "")
        .replace("(", "")
        .replace(")", "")
        .strip()
    )


# ==================================================
# GET ACTIVE CATEGORIES
# Used by the product form
# ==================================================

@router.get("/categories/")
def get_product_categories():

    try:
        response = (
            supabase.table("categories")
            .select("id, name, description, image_url")
            .eq("is_active", True)
            .order("name")
            .execute()
        )

        return {
            "success": True,
            "categories": response.data or []
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not retrieve categories: {str(error)}"
        )


# ==================================================
# ADMIN: GET ALL PRODUCTS
# Includes active and inactive products
# ==================================================

@router.get("/manage/")
def manage_products(
    admin=Depends(get_current_admin),
    search: Optional[str] = None,
    category_id: Optional[UUID] = None,
    is_active: Optional[bool] = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=100, ge=1, le=200)
):

    try:
        start = (page - 1) * limit
        end = start + limit - 1

        query = (
            supabase.table("products")
            .select("*")
        )
        if search:
            term = clean_search_term(search)

            if term:
                query = query.or_(
                    f"name.ilike.%{term}%,"
                    f"sku.ilike.%{term}%,"
                    f"brand.ilike.%{term}%"
                )

        if category_id:
            query = query.eq(
                "category_id",
                str(category_id)
            )

        if is_active is not None:
            query = query.eq("is_active", is_active)

        response = (
            query
            .order("created_at", desc=True)
            .range(start, end)
            .execute()
        )

        return {
            "success": True,
            "page": page,
            "limit": limit,
            "products": response.data or []
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not retrieve products: {str(error)}"
        )


@router.get("/manage/count")
def count_managed_products(admin=Depends(get_current_admin)):
    try:
        response = supabase.table("products").select("id", count="exact", head=True).execute()
        return {"success": True, "total": response.count or 0}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Could not count products: {str(error)}")


# ==================================================
# UPLOAD PRODUCT IMAGE
# ADMIN ONLY
# ==================================================

@router.post("/upload-image")
async def upload_product_image(
    file: UploadFile = File(...),
    admin=Depends(get_current_admin)
):

    allowed_types = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
    }

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are allowed"
        )

    contents = await file.read()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="The uploaded image is empty"
        )

    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image must not exceed 5 MB"
        )

    extension = allowed_types[file.content_type]

    filename = f"{uuid4()}{extension}"

    storage_path = f"products/{filename}"

    try:

        supabase.storage.from_("product-images").upload(
            path=storage_path,
            file=contents,
            file_options={
                "content-type": file.content_type,
                "upsert": "false"
            }
        )

        public_url = (
            supabase.storage
            .from_("product-images")
            .get_public_url(storage_path)
        )

        return {
            "success": True,
            "message": "Image uploaded successfully",
            "image_url": public_url,
            "storage_path": storage_path
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Image upload failed: {str(error)}"
        )

    finally:
        await file.close()


# ==================================================
# GET ALL ACTIVE PRODUCTS
# PUBLIC STOREFRONT ENDPOINT
# ==================================================

@router.get("/")
def get_products(
    search: Optional[str] = None,
    category_id: Optional[UUID] = None,
    brand: Optional[str] = None,
    featured: Optional[bool] = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100)
):

    try:

        start = (page - 1) * limit
        end = start + limit - 1

        query = (
            supabase.table("products")
            .select("*", count="exact")
            .eq("is_active", True)
        )

        if search:
            term = clean_search_term(search)

            if term:
                query = query.or_(
                    f"name.ilike.%{term}%,"
                    f"sku.ilike.%{term}%,"
                    f"brand.ilike.%{term}%"
                )

        if category_id:
            query = query.eq(
                "category_id",
                str(category_id)
            )

        if brand:
            query = query.ilike("brand", brand)

        if featured is not None:
            query = query.eq("is_featured", featured)

        response = (
            query
            .order("created_at", desc=True)
            .range(start, end)
            .execute()
        )

        return {
            "success": True,
            "page": page,
            "limit": limit,
            "total": response.count or 0,
            "products": response.data or []
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Could not retrieve products: {str(error)}"
        )


# ==================================================
# CREATE PRODUCT
# ADMIN ONLY
# ==================================================

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_product(
    product: ProductCreate,
    admin=Depends(get_current_admin)
):

    try:

        product_data = product.model_dump(
            mode="json"
        )

        response = (
            supabase.table("products")
            .insert(product_data)
            .execute()
        )

        return {
            "success": True,
            "message": "Product created successfully",
            "product": response.data[0]
        }

    except Exception as error:

        raise HTTPException(
            status_code=400,
            detail=f"Could not create product: {str(error)}"
        )


# ==================================================
# UPDATE PRODUCT
# ADMIN ONLY
# ==================================================

@router.patch("/{product_id}")
def update_product(
    product_id: UUID,
    product: ProductUpdate,
    admin=Depends(get_current_admin)
):

    try:

        product_data = product.model_dump(
            mode="json",
            exclude_unset=True
        )

        if not product_data:
            raise HTTPException(
                status_code=400,
                detail="No product information provided"
            )

        product_data["updated_at"] = datetime.now(
            timezone.utc
        ).isoformat()

        response = (
            supabase.table("products")
            .update(product_data)
            .eq("id", str(product_id))
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Product not found"
            )

        return {
            "success": True,
            "message": "Product updated successfully",
            "product": response.data[0]
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=400,
            detail=f"Could not update product: {str(error)}"
        )


# ==================================================
# DEACTIVATE PRODUCT
# ADMIN ONLY
# ==================================================

@router.delete("/{product_id}")
def deactivate_product(
    product_id: UUID,
    admin=Depends(get_current_admin)
):

    try:

        response = (
            supabase.table("products")
            .update({
                "is_active": False,
                "updated_at": datetime.now(
                    timezone.utc
                ).isoformat()
            })
            .eq("id", str(product_id))
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Product not found"
            )

        return {
            "success": True,
            "message": "Product deactivated successfully"
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=400,
            detail=f"Could not deactivate product: {str(error)}"
        )


# ==================================================
# GET SINGLE ACTIVE PRODUCT
# PUBLIC STOREFRONT ENDPOINT
# ==================================================

@router.get("/{product_id}")
def get_product(product_id: UUID):

    try:

        response = (
            supabase.table("products")
            .select("*")
            .eq("id", str(product_id))
            .eq("is_active", True)
            .maybe_single()
            .execute()
        )

        if not response or not response.data:
            raise HTTPException(
                status_code=404,
                detail="Product not found"
            )

        return {
            "success": True,
            "product": response.data
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Could not retrieve product: {str(error)}"
        )
