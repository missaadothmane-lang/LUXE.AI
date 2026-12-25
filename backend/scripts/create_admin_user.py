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
    parser = argparse.ArgumentParser(description="Create or update an admin user.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--name", default="Admin", help="Admin display name")
    parser.add_argument("--password", help="Admin password. If omitted, you will be prompted.")
    args = parser.parse_args()

    password = args.password or getpass.getpass("Password: ")
    if len(password) < 8:
        raise SystemExit("Password must be at least 8 characters.")

    with SessionLocal() as db:
        user = db.query(User).filter(User.email == args.email).first()
        if user:
            user.name = args.name
            user.password = hash_password(password)
            user.role = UserRole.ADMIN
            user.status = UserStatus.ACTIVE
            action = "Updated"
        else:
            user = User(
                name=args.name,
                email=args.email,
                password=hash_password(password),
                role=UserRole.ADMIN,
                status=UserStatus.ACTIVE,
            )
            db.add(user)
            action = "Created"
        db.commit()
        print(f"{action} admin user: {args.email}")


if __name__ == "__main__":
    main()
