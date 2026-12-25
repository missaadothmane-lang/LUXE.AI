from sqlalchemy import Column, Integer, String

from app.db.base import Base


class SearchLog(Base):
    __tablename__ = "search_logs"

    id = Column(Integer, primary_key=True, index=True)
    query = Column(String, index=True, nullable=False)

