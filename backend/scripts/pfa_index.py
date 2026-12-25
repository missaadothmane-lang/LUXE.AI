from dotenv import load_dotenv
load_dotenv('.env.pfa',override=True)
from app.main import app
from app.db.base import SessionLocal
from app.models.product import Product
from app.services import ai_service as ai
with SessionLocal() as db:
    products=db.query(Product).order_by(Product.id).all()
    client=ai._get_qdrant_client()
    assert client is not None
    print('Dimensions',len(ai._embed("watch") or []))
    assert ai._sync_products_to_qdrant(products)
    print('Points:',client.count(ai.QDRANT_COLLECTION,exact=True).count)
    for q in ['watch','hoodie','montre']:
        matches=ai._qdrant_rank_products(products,q,3)
        print(q,[p.name for p in matches])
        assert matches

