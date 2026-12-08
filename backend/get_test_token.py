
from getpass import getpass
from supabase import create_client
from app.core.config import settings


client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_PUBLISHABLE_KEY
)

email = input("Administrator email: ")
password = getpass("Administrator password: ")

try:
    response = client.auth.sign_in_with_password({
        "email": email,
        "password": password
    })

    if response.session:
        print("\nLogin successful!")
        print("\nYour access token:\n")
        print(response.session.access_token)
    else:
        print("Login failed. No access token returned.")

except Exception as error:
    print("Login error:", error)
