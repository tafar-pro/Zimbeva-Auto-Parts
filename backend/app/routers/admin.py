
from fastapi import APIRouter, Depends

from app.dependencies.auth import get_current_admin


router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


@router.get("/me")
def get_admin_profile(user=Depends(get_current_admin)):
    """
    Verify the authenticated user has administrator permissions.
    """

    return {
        "success": True,
        "message": "Administrator verified successfully",
        "admin": {
            "id": str(user.id),
            "email": user.email
        }
    }
