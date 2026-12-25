from dotenv import load_dotenv
import os,secrets
load_dotenv(".env.pfa",override=True)
os.environ["GEMINI_API_KEY"]=""
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.main import app
from app.db.base import engine,get_db
from app.services import ai_service as ai
assert engine.url.port==55432
with engine.connect() as connection:
    tx=connection.begin()
    def override():
        with Session(connection,join_transaction_mode="create_savepoint") as db:
            yield db
    app.dependency_overrides[get_db]=override
    c=TestClient(app,raise_server_exceptions=True)
    def call(method,path,expected=200,**kw):
        r=c.request(method,path,**kw)
        print(path,r.status_code,flush=True)
        assert r.status_code==expected,(path,r.status_code)
        return r.json()
    try:
        products=call('GET','/products')
        assert products and all(not p['name'].endswith('[Démo]') for p in products)
        call('GET','/api/me/history',401)
        login={'email':'test-'+secrets.token_hex(5)+'@example.com','password':'X1!'+secrets.token_hex(10)}
        call('POST','/auth/register',201,json=dict(name='PFA Test',**login))
        token=call('POST','/auth/login',json=login)['access_token']
        c.headers['Authorization']='Bearer '+token
        call('GET','/auth/me')
        pid=products[0]['id']
        call('PUT','/api/wishlist',json={'ids':[pid]})
        assert call('GET','/api/wishlist')==[pid]
        assert call('GET',f'/api/catalog/{pid}/details')['images']
        call('GET','/api/categories')
        steps=call('GET','/api/ai/style-quiz')['steps']
        answers={step['id']:step['options'][0]['value'] for step in steps}
        call('POST','/api/ai/style-quiz',json=answers)
        call('POST','/api/ai/recommendations',json={'limit':4})
        call('POST','/api/ai/chat?save_history=true',json={'message':'watch'})
        call('POST','/api/orders',409,json={'items':[{'product_id':pid,'quantity':99999}]})
        call('POST','/cart',json={'product_id':pid,'quantity':1})
        call('POST','/api/orders',201,json={'city':'Rabat','address':'Test'})
        assert not call('GET','/cart')
        h=call('GET','/api/me/history')
        assert h['profile'] and h['addresses'] and h['payments'] and h['recommendations'] and h['conversations']
        assert ai._sync_products_to_qdrant(connection_products:=Session(connection).query(ai.Product).all())
        assert ai._qdrant_rank_products(connection_products,'montre',1)
        for q in ['montre','watch','hoodie']:
            results=call('GET','/api/ai/search',params={'q':q})
            print(q,results[0]['name'])
            assert ('hoodie' if q=='hoodie' else 'watch') in results[0]['name'].lower()
        from app.api.auth import get_current_admin
        from app.models.user import User,UserRole
        app.dependency_overrides[get_current_admin]=lambda:User(id=-1,role=UserRole.ADMIN)
        call('GET','/api/admin/users')
        call('GET','/api/admin/orders')
        assert call('GET','/api/admin/orders/count')>=101
        print('PASS')
    finally:
        tx.rollback()
        app.dependency_overrides.clear()


