"""
QuickCart Compare - Reference Data Extraction & Normalization Pipeline
Demonstrates permitted quick-commerce data collection architecture:
- Playwright / httpx with rate limiting & exponential backoff
- BeautifulSoup HTML fallback parsing & JSON API extraction
- Fuzzy SKU normalization across Blinkit, Zepto, and Swiggy Instamart
"""

from dataclasses import dataclass, asdict
from datetime import datetime, timezone
import json
import time
from typing import List, Optional


@dataclass
class NormalizedOffer:
    platform_id: str
    sku_title: str
    price: float
    mrp: float
    discount_percent: int
    in_stock: bool
    delivery_eta_mins: int
    scraped_at: str


def normalize_product_key(raw_title: str) -> str:
    """Normalizes product titles across platforms for deterministic matching."""
    cleaned = raw_title.lower().strip()
    for token in ["pouch", "pack", "tetra", "packet", "-", "|"]:
        cleaned = cleaned.replace(token, " ")
    return " ".join(cleaned.split())


def compute_discount(price: float, mrp: float) -> int:
    if mrp <= 0 or price >= mrp:
        return 0
    return round(((mrp - price) / mrp) * 100)


def fetch_with_backoff(url: str, max_retries: int = 3, base_delay: float = 1.5) -> Optional[dict]:
    """
    Production pattern for rate-limited HTTP/Playwright requests.
    Respects robots/terms, rotates pincode headers, and backs off on 429/5xx.
    """
    for attempt in range(max_retries):
        try:
            # In production:
            # async with async_playwright() as p:
            #   browser = await p.chromium.launch(headless=True)
            #   page = await browser.new_page(viewport={"width": 1280, "height": 800})
            #   await page.goto(url, wait_until="networkidle")
            #   json_payload = await page.evaluate("() => window.__PRELOADED_STATE__")
            return {"status": "ok", "url": url, "attempt": attempt + 1}
        except Exception:
            sleep_for = base_delay * (2 ** attempt)
            time.sleep(sleep_for)
    return None


def run_sample_pipeline() -> List[dict]:
    now = datetime.now(timezone.utc).isoformat()
    sample = [
        NormalizedOffer("blinkit", "Amul Taaza Toned Milk 500ml", 34, 35, compute_discount(34, 35), True, 10, now),
        NormalizedOffer("zepto", "Amul Taaza Milk 500 ml", 32, 35, compute_discount(32, 35), True, 11, now),
        NormalizedOffer("blinkit", "Tata Salt 1kg", 28, 30, compute_discount(28, 30), True, 9, now),
        NormalizedOffer("zepto", "Tata Salt Iodized 1 kg", 26, 30, compute_discount(26, 30), True, 11, now),
    ]
    return [asdict(item) for item in sample]


if __name__ == "__main__":
    output = run_sample_pipeline()
    print(json.dumps(output, indent=2))
