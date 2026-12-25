"""Content-based image retrieval using color and texture embeddings."""

import os
from functools import lru_cache
from io import BytesIO
from math import sqrt
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

import httpx
from PIL import Image, ImageFilter, ImageOps

from app.models.product import Product

MAX_PHOTO_BYTES = 4 * 1024 * 1024
MAX_PHOTO_PIXELS = 16_000_000
MIN_VISUAL_SIMILARITY = 0.70
MIN_ALTERNATIVE_SIMILARITY = 0.50
PUBLIC_DIR = Path(__file__).resolve().parents[3] / "frontend" / "public"
IMAGE_ERRORS = (OSError, ValueError, Image.DecompressionBombError)


def decode_photo(data: bytes) -> Image.Image:
    with Image.open(BytesIO(data), formats=["JPEG", "PNG", "WEBP", "AVIF"]) as source:
        if source.width * source.height > MAX_PHOTO_PIXELS:
            raise ValueError("Image too large")
        image = ImageOps.exif_transpose(source).convert("RGBA")
        image.thumbnail((512, 512), Image.Resampling.LANCZOS)
        background = Image.new("RGBA", image.size, "white")
        return Image.alpha_composite(background, image).convert("RGB")


def _embedding(image: Image.Image) -> tuple[float, ...]:
    sample = ImageOps.fit(image, (64, 64), method=Image.Resampling.LANCZOS)
    hsv = sample.convert("HSV")
    edges = sample.convert("L").filter(ImageFilter.FIND_EDGES).crop((1, 1, 63, 63))

    colors = [0] * 28
    for hue, saturation, value in hsv.getdata():
        if value >= 235 and saturation < 24:
            continue
        if value < 40 or saturation < 38:
            colors[value // 64] += 1
        else:
            colors[4 + 2 * (hue * 12 // 256) + (value >= 160)] += 1

    edge_counts = [0] * 8
    for value in edges.getdata():
        edge_counts[value * 8 // 256] += 1

    # Ignore near-white studio backgrounds when comparing garment colors.
    color_total = sum(colors)
    if not color_total:
        colors[3] = 1
        color_total = 1
    return tuple(sqrt(0.85 * count / color_total) for count in colors) + tuple(
        sqrt(0.15 * count / (62 * 62)) for count in edge_counts
    )


@lru_cache(maxsize=512)
def _local_embedding(path: Path, modified_at: int, size: int) -> tuple[float, ...]:
    if size > MAX_PHOTO_BYTES:
        raise ValueError("Image too large")
    with path.open("rb") as image_file:
        data = image_file.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise ValueError("Image too large")
    return _embedding(decode_photo(data))


@lru_cache(maxsize=512)
def _blob_embedding(url: str) -> tuple[float, ...]:
    return _download_embedding(url)


def _download_embedding(url: str) -> tuple[float, ...]:
    with httpx.stream("GET", url, timeout=3.0, follow_redirects=False) as response:
        response.raise_for_status()
        data = bytearray()
        for chunk in response.iter_bytes():
            data.extend(chunk)
            if len(data) > MAX_PHOTO_BYTES:
                raise ValueError("Image too large")
    return _embedding(decode_photo(bytes(data)))


def _catalog_embedding(reference: str) -> tuple[float, ...] | None:
    try:
        url = urlsplit(reference)
        if url.scheme == "https" and url.hostname and url.hostname.endswith(".public.blob.vercel-storage.com"):
            if url.port in (None, 443) and url.username is None and url.password is None:
                return _blob_embedding(reference)
        if url.scheme or url.netloc or not url.path.startswith(("/images/", "/uploads/")):
            return None
        relative = unquote(url.path).lstrip("/")
        path = (PUBLIC_DIR / relative).resolve()
        if not path.is_relative_to(PUBLIC_DIR):
            return None
        try:
            stat = path.stat()
        except FileNotFoundError:
            # The frontend assets may be hosted separately from the API.
            origin = os.getenv("CATALOG_IMAGE_ORIGIN", "").rstrip("/")
            if origin:
                return _download_embedding(f"{origin}/{quote(path.relative_to(PUBLIC_DIR).as_posix())}")
            return None
        return _local_embedding(path, stat.st_mtime_ns, stat.st_size)
    except (*IMAGE_ERRORS, httpx.HTTPError):
        return None


def search_by_photo(
    photo: Image.Image, products: list[Product], limit: int = 4
) -> tuple[list[Product], Product | None] | None:
    query = _embedding(photo)
    indexed = {}
    matches = []
    for product in products:
        if product.image not in indexed:
            indexed[product.image] = _catalog_embedding(product.image)
        vector = indexed[product.image]
        if vector is not None:
            similarity = sum(left * right for left, right in zip(query, vector))
            matches.append((similarity, product))
    if products and not matches:
        return None

    matches.sort(key=lambda match: (-match[0], match[1].price, match[1].id))
    similar = [product for similarity, product in matches[:limit] if similarity >= MIN_VISUAL_SIMILARITY]
    alternative = matches[0][1] if not similar and matches and matches[0][0] >= MIN_ALTERNATIVE_SIMILARITY else None
    return similar, alternative
