import sys
from pathlib import Path
from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
load_dotenv()

from app.services.ai_service import _get_gemini_client
from PIL import Image

client = _get_gemini_client()
if client is None:
    print("Error: Gemini client is None. Check if GEMINI_API_KEY is configured correctly.")
    sys.exit(1)

img_path = Path(__file__).resolve().parents[2] / "frontend" / "public" / "images" / "watch1.jpg"
if not img_path.exists():
    print(f"Error: image not found at {img_path}")
    sys.exit(1)

img = Image.open(img_path)
for m in ['gemini-2.5-flash', 'gemini-2.0-flash']:
    print(f"--- Testing {m} ---")
    try:
        res = client.models.generate_content(
            model=m,
            contents=[img, 'Give a concise 1-sentence visual description of this product.']
        )
        print(f"SUCCESS {m}: {res.text}")
    except Exception as e:
        print(f"ERROR {m}: {e}")
