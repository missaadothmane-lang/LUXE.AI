"""Run from backend with python -m scripts.pfa_migrate. Never writes SQLite."""
import os, sqlite3
from datetime import datetime, timezone
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import Boolean, DateTime, select, text, inspect
from sqlalchemy.orm import Session

root = Path(__file__).resolve().parents[1]
load_dotenv(root / '.env.pfa', override=True)
from app.db.base import Base, engine
from app.models import category, contact_message, order, product, review, search_log, setting, user, notification

def normalize(x):
    if isinstance(x, datetime):
        return x.astimezone(timezone.utc).replace(tzinfo=None)
    return getattr(x, 'value', x)

def run():
    if (engine.url.host,engine.url.port,engine.url.database)!=('127.0.0.1',55432,'ecommerceintel'):
        raise RuntimeError('Target must be the dedicated local database')
    source=sqlite3.connect((root/'sql_app.db').as_uri()+'?mode=ro',uri=True)
    source.row_factory=sqlite3.Row
    source.execute('BEGIN')
    assert not source.execute('pragma foreign_key_check').fetchall()
    with engine.begin() as db:
        db.execute(text("SET LOCAL TIME ZONE 'UTC'"))
        existing=set(inspect(db).get_table_names())
        if existing:
            raise RuntimeError('Destination non vide. Aucun écrasement.')
        Base.metadata.create_all(db)
        originals={}
        for t in Base.metadata.sorted_tables:
            rows=[dict(r) for r in source.execute(f'SELECT * FROM "{t.name}"')]
            for r in rows:
                assert set(r)==set(t.columns.keys())
                for col in t.columns:
                    v=r[col.name]
                    if v is None: continue
                    if isinstance(col.type,Boolean): r[col.name]=bool(v)
                    if isinstance(col.type,DateTime):
                        dt=datetime.fromisoformat(v)
                        r[col.name]=dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
            if rows: db.execute(t.insert(),rows)
            if 'id' in t.columns:
                db.execute(text(f"SELECT setval(pg_get_serial_sequence('{t.name}','id'),coalesce(max(id),0)+1,false) FROM {t.name}"))
            originals[t]=rows
        sql=(root/'scripts'/'pfa.sql').read_text(encoding='utf-8-sig')
        db.execute(text(sql))
        for t,rows in originals.items():
            k=list(t.primary_key.columns)[0].name
            migrated={r[k]:r for r in db.execute(select(t)).mappings()}
            for r in rows:
                for field,value in r.items():
                    assert normalize(migrated[r[k]][field])==normalize(value),(t.name,field)
        counts={n:db.scalar(text(f'SELECT count(*) FROM "{n}"')) for n in inspect(db).get_table_names()}
        print(counts)
        assert len(counts)==21
        print('Original records verified:',sum(map(len,originals.values())))
    source.close()

if __name__=='__main__': run()
