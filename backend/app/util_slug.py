import re
import unicodedata

from sqlalchemy.orm import Session

from app.models import Resource


def slugify(title: str) -> str:
    s = unicodedata.normalize("NFKD", title)
    s = s.encode("ascii", "ignore").decode("ascii").lower().strip()
    s = re.sub(r"[\s_]+", "-", s)
    s = re.sub(r"-+", "-", s).strip("-")
    return s or "ressource"


def unique_resource_slug(db: Session, base: str) -> str:
    slug = base[:240]
    n = 0
    while True:
        candidate = slug if n == 0 else f"{slug}-{n}"
        exists = db.query(Resource.id).filter(Resource.slug == candidate).first()
        if not exists:
            return candidate
        n += 1
