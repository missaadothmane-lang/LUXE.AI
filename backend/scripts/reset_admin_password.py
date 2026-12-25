import argparse
import getpass
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1]))

from app.db.base import SessionLocal
from app.models import category, order, product, search_log
from app.models.user import User, UserRole, UserStatus
from app.services.auth_service import hash_password


def main() -> None:
    parser = argparse.ArgumentParser(description="Reset an admin user's password.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--password", help="New password. If omitted, you will be prompted.")
    args = parser.parse_args()

    password = args.password or getpass.getpass("New password: ")
    if len(password) < 8:
        raise SystemExit("Password must be at least 8 characters.")

    with SessionLocal() as db:
        user = db.query(User).filter(User.email == args.email).first()
        if not user:
            raise SystemExit("User not found.")
        if user.role != UserRole.ADMIN:
            raise SystemExit("User is not an admin.")

        user.password = hash_password(password)
        user.status = UserStatus.ACTIVE
        db.commit()
        print(f"Password reset for admin: {user.email}")


if __name__ == "__main__":
    main()
