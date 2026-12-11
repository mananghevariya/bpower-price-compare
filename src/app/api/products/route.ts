import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { INITIAL_PRODUCTS } from "@/data/catalog";
import { getDb } from "@/lib/mongodb";
import { filterAndSortProducts } from "@/lib/priceEngine";
import type { GroceryProduct, PlatformId, SortOption } from "@/types/product";

// In-memory fallback store when MONGODB_URI is not configured
let liveCatalog: GroceryProduct[] = structuredClone(INITIAL_PRODUCTS);

const QuerySchema = z.object({
  q: z.string().max(100).optional(),
  category: z.string().max(60).optional(),
  platform: z.enum(["all", "blinkit", "zepto", "instamart"]).optional(),
  sort: z
    .enum(["lowest-price", "highest-price", "highest-discount", "fastest-delivery"])
    .optional(),
  inStock: z.enum(["true", "false"]).optional(),
});

async function loadCatalog(): Promise<{ items: GroceryProduct[]; persistence: "mongodb" | "memory" }> {
  try {
    const db = await getDb();
    if (!db) {
      return { items: liveCatalog, persistence: "memory" };
    }

    const col = db.collection<GroceryProduct>("products");
    const count = await col.countDocuments();
    if (count === 0) {
      await col.insertMany(structuredClone(INITIAL_PRODUCTS));
    }
    const docs = await col.find({}, { projection: { _id: 0 } }).toArray();
    return { items: docs, persistence: "mongodb" };
  } catch {
    return { items: liveCatalog, persistence: "memory" };
  }
}

export async function GET(request: NextRequest) {
  try {
    const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = QuerySchema.safeParse(rawParams);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { items, persistence } = await loadCatalog();
    const { q, category, platform, sort, inStock } = parsed.data;
    const products = filterAndSortProducts(items, {
      query: q,
      category,
      platformId: (platform as PlatformId | "all") ?? "all",
      sortBy: (sort as SortOption) ?? "lowest-price",
      inStockOnly: inStock === "true",
    });

    return NextResponse.json({
      count: products.length,
      persistence,
      syncedAt: new Date().toISOString(),
      products,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch product price comparisons" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const now = new Date().toISOString();
    const { items, persistence } = await loadCatalog();

    const updated = items.map((product) => ({
      ...product,
      offers: product.offers.map((offer) => {
        const delta = Math.random() > 0.7 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const nextPrice = Math.max(10, Math.min(offer.mrp, offer.price + delta));
        const nextDiscount =
          offer.mrp > 0 ? Math.max(0, Math.round(((offer.mrp - nextPrice) / offer.mrp) * 100)) : 0;
        return {
          ...offer,
          price: nextPrice,
          discountPercent: nextDiscount,
          lastUpdated: now,
        };
      }),
    }));

    if (persistence === "mongodb") {
      const db = await getDb();
      if (db) {
        const col = db.collection<GroceryProduct>("products");
        await col.bulkWrite(
          updated.map((p) => ({
            updateOne: {
              filter: { id: p.id },
              update: { $set: { offers: p.offers } },
              upsert: true,
            },
          }))
        );
      }
    } else {
      liveCatalog = updated;
    }

    return NextResponse.json({
      status: "refreshed",
      persistence,
      syncedAt: now,
      products: updated,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to refresh price feed" },
      { status: 500 }
    );
  }
}
