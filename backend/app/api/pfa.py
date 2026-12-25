"""PostgreSQL extensions. Only registered on the migrated database."""
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text, inspect
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from app.api.auth import get_current_user, oauth2_scheme
from app.db.base import get_db
from app.models.product import Product
from app.models.user import User

router = APIRouter(prefix="/api", tags=["PFA"])

def optional_member(token=Depends(oauth2_scheme), db: Session=Depends(get_db)):
    if token and db.bind.dialect.name == "postgresql" and inspect(db.connection()).has_table("style_profiles"):
        try:
            return get_current_user(token,db)
        except HTTPException:
            return None
    return None

def remember(db, member, *, profile=None, products=None, exchange=None):
    if member is None:
        return
    uid = member.id
    if profile is not None:
        db.execute(text("""INSERT INTO style_profiles(user_id,profile) VALUES(:uid,CAST(:p AS jsonb))
          ON CONFLICT(user_id) DO UPDATE SET profile=excluded.profile, updated_at=now()"""),
          {"uid":uid,"p":json.dumps(profile)})
    if products:
        db.execute(text("INSERT INTO ai_recommendations(user_id,product_id,source) VALUES(:uid,:pid,'quiz')"),
                   [{"uid":uid,"pid":p.id} for p in products])
    if exchange:
        db.execute(text("INSERT INTO conversations(user_id,question,answer) VALUES(:uid,:q,:a)"),
                   {"uid":uid,"q":exchange[0],"a":exchange[1]})
    db.commit()

class Favorites(BaseModel):
    ids: list[int] = Field(max_length=500)

@router.get("/wishlist")
def favorites(db:Session=Depends(get_db), user:User=Depends(get_current_user)):
    return list(db.execute(text("SELECT product_id FROM wishlist WHERE user_id=:u ORDER BY created_at, product_id"),{"u":user.id}).scalars())

@router.put("/wishlist")
def replace_favorites(body:Favorites,db:Session=Depends(get_db),user:User=Depends(get_current_user)):
    uid=user.id
    db.query(User).filter(User.id==uid).with_for_update().one()
    ids=list(dict.fromkeys(body.ids))
    db.execute(text("DELETE FROM wishlist WHERE user_id=:u"),{"u":uid})
    if ids:
        db.execute(text("""INSERT INTO wishlist(user_id,product_id)
          SELECT :u,id FROM products WHERE id=ANY(:ids)"""),{"u":uid,"ids":ids})
    db.commit()
    return {"saved":True}

@router.get("/catalog/{pid}/details")
def details(pid:int,db:Session=Depends(get_db)):
    if not db.get(Product,pid):
        raise HTTPException(404,"Product not found")
    def rows(sql):
        return [dict(row) for row in db.execute(text(sql),{"p":pid}).mappings()]
    return {"images":rows("SELECT url,position FROM product_images WHERE product_id=:p ORDER BY position"),
            "variants":rows("SELECT sku,size,color FROM product_variants WHERE product_id=:p ORDER BY sku")}

@router.get("/coupons/{code}")
def check_coupon(code:str,db:Session=Depends(get_db),user:User=Depends(get_current_user)):
    row=db.execute(text("SELECT code,discount_percent,expires_at FROM coupons WHERE code=:c AND active AND expires_at>now()"),{"c":code}).mappings().first()
    if not row:
        raise HTTPException(404,"Coupon indisponible")
    return dict(row)

@router.get("/me/history")
def history(db:Session=Depends(get_db),user:User=Depends(get_current_user)):
    queries={
        "addresses":"SELECT id,address,city FROM addresses WHERE user_id=:uid ORDER BY id DESC",
        "payments":"SELECT p.order_id,p.amount,p.status,p.method FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.user_id=:uid ORDER BY p.order_id DESC",
        "profile":"SELECT profile,updated_at FROM style_profiles WHERE user_id=:uid",
        "recommendations":"SELECT product_id,created_at FROM ai_recommendations WHERE user_id=:uid ORDER BY id DESC LIMIT 50",
        "conversations":"SELECT question,answer,created_at FROM conversations WHERE user_id=:uid ORDER BY id DESC LIMIT 20"
    }
    return {key:[dict(r) for r in db.execute(text(sql),{"uid":user.id}).mappings()] for key,sql in queries.items()}

