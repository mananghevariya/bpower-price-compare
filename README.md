# QuickCart Compare — Quick-Commerce Price Aggregator (Task 1)

Real-time price comparison platform for **Blinkit, Zepto, and Swiggy Instamart** built with **Next.js (App Router), TypeScript, Tailwind CSS, Zod, Vitest**, plus a **Python/Playwright data extraction pipeline** and **PostgreSQL schema**.

## Key Features
- **Real-Time Price Comparison:** Search grocery SKUs, filter by category/platform/stock, sort by price, discount, or delivery ETA.
- **Lowest Price Highlighting:** Automatically highlights the cheapest *in-stock* offer per product (`LOWEST` badge) and shows MRP, discount %, delivery ETA, and `Last Updated` timestamp.
- **Smart Basket Compare:** Calculates total cart cost (items + delivery fee) across Blinkit, Zepto, and Swiggy Instamart, plus Smart Split-Cart savings.
- **REST API (`/api/products`):**
  - `GET /api/products?q=&category=&platform=&sort=&inStock=` (Zod-validated query parameters)
  - `POST /api/products` (Simulates worker queue refresh updating prices & timestamps)
- **Data Extraction & DB Architecture (`scripts/scraper_pipeline.py` & `schema.sql`):** Demonstrates Playwright + BeautifulSoup extraction, exponential backoff, SKU normalization, and normalized PostgreSQL schema.

## Project Structure
```
src/
├── app/api/products/route.ts    # REST API with Zod validation
├── components/PriceCompareApp.tsx
├── data/catalog.ts              # Sample & extended grocery catalog
├── lib/priceEngine.ts           # Lowest-offer, filtering, sorting & cart math
├── tests/priceEngine.test.ts    # Vitest unit tests
└── types/product.ts
scripts/scraper_pipeline.py      # Python/Playwright reference pipeline
schema.sql                       # PostgreSQL relational schema
```

## Local Setup & Verification
```bash
npm install
npm test        # Runs Vitest unit tests
npm run build   # Type-checks & builds production bundle
npm run dev     # Starts local server at http://localhost:3000
```
