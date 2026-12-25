import os
os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

from app.main import app


