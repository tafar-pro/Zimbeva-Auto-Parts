
from app.database.supabase import supabase

try:
    response = (
        supabase
        .table("categories")
        .select("id, name")
        .limit(10)
        .execute()
    )

    print("\nSUPABASE DATABASE TEST")
    print("----------------------")
    print("Database connection: SUCCESSFUL")
    print("Categories retrieved:")

    for category in response.data:
        print("-", category["name"])

except Exception as error:
    print("Database test failed:")
    print(error)
