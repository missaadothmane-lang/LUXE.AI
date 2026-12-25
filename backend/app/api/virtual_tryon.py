"""
Virtual Try-On API — uses Replicate's IDM-VTON model.
Endpoints:
  POST /api/virtual-tryon/predict   → starts a prediction, returns id
  GET  /api/virtual-tryon/status/{id} → polls prediction status + result URL
"""

import os
import anyio
import requests
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/virtual-tryon", tags=["virtual-tryon"])

REPLICATE_API_TOKEN = os.getenv("REPLICATE_API_TOKEN", "")

# IDM-VTON model on Replicate — state-of-the-art clothing try-on
# https://replicate.com/cuuupid/idm-vton
MODEL_VERSION = "906425dbca90663ff5427624839572cc56ea7d380343d13e2a4c4b09d3f0c30f"

REPLICATE_HEADERS = lambda: {
    "Authorization": f"Token {REPLICATE_API_TOKEN}",
    "Content-Type": "application/json",
}


# ─── schemas ──────────────────────────────────────────────────────────────────

class TryOnRequest(BaseModel):
    """
    model_image   : URL OR base64 data URI of the person photo (full body)
    garment_image : URL OR base64 data URI of the garment (flat-lay or on model)
    garment_desc  : text description e.g. "grey oversized hoodie"
    category      : "upper_body" | "lower_body" | "dresses"
    """
    model_image: str
    garment_image: str
    garment_desc: str = "a clothing item"
    category: str = "upper_body"


class PredictionOut(BaseModel):
    prediction_id: str
    status: str            # "starting" | "processing" | "succeeded" | "failed"
    output_url: str | None = None
    error: str | None = None


# ─── helpers ──────────────────────────────────────────────────────────────────

def _extract_output(data: dict) -> str | None:
    """Safely pull the first image URL from Replicate's output field."""
    output = data.get("output")
    if isinstance(output, list) and output:
        return output[0]
    if isinstance(output, str) and output:
        return output
    return None


# ─── routes ───────────────────────────────────────────────────────────────────

@router.post("/predict", response_model=PredictionOut)
async def create_prediction(req: TryOnRequest):
    """
    Submit a Virtual Try-On job to Replicate.
    Returns immediately with prediction_id and status="starting".
    Poll /status/{prediction_id} until status="succeeded".
    """
    if not REPLICATE_API_TOKEN:
        raise HTTPException(
            status_code=503,
            detail="REPLICATE_API_TOKEN is not configured. Add it to backend/.env."
        )

    payload = {
        "version": MODEL_VERSION,
        "input": {
            "human_img": req.model_image,
            "garm_img": req.garment_image,
            "garment_des": req.garment_desc,
            "is_checked": True,       # auto-masking of the person
            "is_checked_crop": False,  # don't crop the garment
            "denoise_steps": 30,       # quality vs speed trade-off
            "seed": 42,
        },
    }

    resp = await anyio.to_thread.run_sync(
        lambda: requests.post(
            "https://api.replicate.com/v1/predictions",
            headers=REPLICATE_HEADERS(),
            json=payload,
            timeout=30.0,
        )
    )

    if resp.status_code not in (200, 201):
        raise HTTPException(status_code=resp.status_code, detail=resp.text)

    data = resp.json()
    return PredictionOut(
        prediction_id=data["id"],
        status=data["status"],
        output_url=_extract_output(data),
    )


@router.get("/status/{prediction_id}", response_model=PredictionOut)
async def get_status(prediction_id: str):
    """
    Poll the status of a running prediction.
    Call this every 3 seconds from the frontend until status="succeeded" or "failed".
    """
    if not REPLICATE_API_TOKEN:
        raise HTTPException(status_code=503, detail="REPLICATE_API_TOKEN not configured.")

    resp = await anyio.to_thread.run_sync(
        lambda: requests.get(
            f"https://api.replicate.com/v1/predictions/{prediction_id}",
            headers=REPLICATE_HEADERS(),
            timeout=15.0,
        )
    )

    if resp.status_code != 200:
        raise HTTPException(status_code=resp.status_code, detail=resp.text)

    data = resp.json()
    return PredictionOut(
        prediction_id=data["id"],
        status=data["status"],
        output_url=_extract_output(data),
        error=data.get("error"),
    )
