import os
os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from sqlalchemy import inspect, text

load_dotenv()

from app.api import ai, auth, cart, contact, products, recommendations, reviews, search, settings, notifications
from app.admin.users import routes as admin_user_routes
from app.categories import routes as category_routes
from app.db.base import Base, SessionLocal, engine
from app.models import category, contact_message, order, product, review, search_log, setting, user, notification
from app.orders import routes as order_routes
from app.services.product_service import seed_categories, seed_products


def cleanup_orphan_contact_sequence() -> None:
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as connection:
        connection.execute(
            text(
                """
                DO $$
                BEGIN
                    IF to_regclass('public.contact_messages') IS NULL
                       AND to_regclass('public.contact_messages_id_seq') IS NOT NULL THEN
                        DROP SEQUENCE public.contact_messages_id_seq;
                    END IF;
                END $$;
                """
            )
        )


cleanup_orphan_contact_sequence()
Base.metadata.create_all(bind=engine)


def migrate_existing_database() -> None:
    inspector = inspect(engine)
    is_postgresql = engine.dialect.name == "postgresql"
    timestamp_type = "TIMESTAMP WITH TIME ZONE" if is_postgresql else "DATETIME"
    user_role_column = "role::text" if is_postgresql else "role"
    order_status_column = "status::text" if is_postgresql else "status"
    table_names = inspector.get_table_names()
    with engine.begin() as connection:
        if "users" in table_names:
            user_columns = {column["name"] for column in inspector.get_columns("users")}
            if "role" not in user_columns:
                connection.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'customer' NOT NULL"))
                first_user_id = connection.execute(text("SELECT id FROM users ORDER BY id ASC LIMIT 1")).scalar()
                if first_user_id:
                    connection.execute(text("UPDATE users SET role = 'admin' WHERE id = :user_id"), {"user_id": first_user_id})
            connection.execute(text(f"UPDATE users SET role = 'ADMIN' WHERE {user_role_column} = 'admin'"))
            connection.execute(text(f"UPDATE users SET role = 'CLIENT' WHERE {user_role_column} IN ('customer', 'client')"))
            if "status" not in user_columns:
                connection.execute(text("ALTER TABLE users ADD COLUMN status VARCHAR DEFAULT 'ACTIVE' NOT NULL"))
            if "created_at" not in user_columns:
                connection.execute(text(f"ALTER TABLE users ADD COLUMN created_at {timestamp_type}"))
                connection.execute(text("UPDATE users SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL"))
            if "address" not in user_columns:
                connection.execute(text("ALTER TABLE users ADD COLUMN address VARCHAR"))
            if "city" not in user_columns:
                connection.execute(text("ALTER TABLE users ADD COLUMN city VARCHAR"))

        if "orders" in table_names:
            order_columns = {column["name"] for column in inspector.get_columns("orders")}
            if "user_id" not in order_columns:
                connection.execute(text("ALTER TABLE orders ADD COLUMN user_id INTEGER"))
                if "email" in order_columns:
                    connection.execute(
                        text(
                            "UPDATE orders SET user_id = "
                            "(SELECT users.id FROM users WHERE users.email = orders.email LIMIT 1) "
                            "WHERE user_id IS NULL"
                        )
                    )
            if "total_price" not in order_columns:
                connection.execute(text("ALTER TABLE orders ADD COLUMN total_price FLOAT"))
                if "total" in order_columns:
                    connection.execute(text("UPDATE orders SET total_price = total WHERE total_price IS NULL"))
            if "shipping_fee" not in order_columns:
                connection.execute(text("ALTER TABLE orders ADD COLUMN shipping_fee FLOAT DEFAULT 0"))
            if "created_at" not in order_columns:
                connection.execute(text(f"ALTER TABLE orders ADD COLUMN created_at {timestamp_type}"))
                connection.execute(text("UPDATE orders SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL"))
            connection.execute(text(f"UPDATE orders SET status = 'PENDING' WHERE {order_status_column} IN ('Processing', 'processing')"))
            connection.execute(text(f"UPDATE orders SET status = 'PAID' WHERE {order_status_column} IN ('Paid', 'paid')"))
            connection.execute(text(f"UPDATE orders SET status = 'SHIPPED' WHERE {order_status_column} IN ('Shipped', 'shipped')"))
            connection.execute(text(f"UPDATE orders SET status = 'DELIVERED' WHERE {order_status_column} IN ('Delivered', 'delivered')"))
            connection.execute(text(f"UPDATE orders SET status = 'CANCELLED' WHERE {order_status_column} IN ('Cancelled', 'cancelled', 'Canceled', 'canceled')"))
            connection.execute(text("UPDATE orders SET status = 'PENDING' WHERE status IS NULL"))
            connection.execute(
                text(
                    "UPDATE orders SET status = 'PENDING' "
                    f"WHERE {order_status_column} NOT IN ('PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED')"
                )
            )

        if "categories" in table_names:
            category_columns = {column["name"] for column in inspector.get_columns("categories")}
            if "image" not in category_columns:
                connection.execute(text("ALTER TABLE categories ADD COLUMN image VARCHAR"))

        if "products" in table_names:
            product_columns = {column["name"] for column in inspector.get_columns("products")}
            if "store_gender" not in product_columns:
                connection.execute(text("ALTER TABLE products ADD COLUMN store_gender VARCHAR"))
            if "store_section" not in product_columns:
                connection.execute(text("ALTER TABLE products ADD COLUMN store_section VARCHAR"))


migrate_existing_database()

with SessionLocal() as db:
    seed_products(db)
    seed_categories(db)

app = FastAPI(title="EcommerceIntel API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "https://luxe-a.vercel.app",
        "https://luxe-ai-a1wj.vercel.app",
        "https://luxe-ai-n3ti.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(GZipMiddleware, minimum_size=1000)

if engine.dialect.name == "postgresql" and inspect(engine).has_table("style_profiles"):
    from app.api import pfa
    app.include_router(pfa.router)
app.include_router(ai.router)
app.include_router(auth.router)
app.include_router(admin_user_routes.router)
app.include_router(order_routes.router)
app.include_router(category_routes.router)
app.include_router(products.router)
app.include_router(recommendations.router)
app.include_router(reviews.router)
app.include_router(search.router)
app.include_router(settings.router)
app.include_router(cart.router)
app.include_router(contact.router)
app.include_router(notifications.router)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"detail": exc.errors()})


@app.get("/")
def health_check():
    return {"status": "ok", "service": "EcommerceIntel API"}
