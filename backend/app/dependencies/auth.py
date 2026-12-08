
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.database.supabase import supabase

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    try:
        response = supabase.auth.get_user(token)
        user = response.user

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication token"
            )

        return user

    except HTTPException:
        raise

    except Exception as exc:
        print(f"AUTHENTICATION ERROR: {repr(exc)}")

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed or token expired"
        )


def get_current_admin(
    user=Depends(get_current_user)
):
    try:
        profile = (
            supabase.table("profiles")
            .select("id, role")
            .eq("id", str(user.id))
            .single()
            .execute()
        )

        print("ADMIN CHECK USER ID:", user.id)
        print("ADMIN CHECK PROFILE:", profile.data)

        if not profile.data or profile.data.get("role") != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Administrator access required"
            )

        return user

    except HTTPException:
        raise

    except Exception as exc:
        print(f"ADMIN PERMISSION ERROR: {repr(exc)}")

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Could not verify administrator permissions"
        )
