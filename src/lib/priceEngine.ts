import { PLATFORMS } from "@/data/catalog";
import type {
  CartComparisonSummary,
  CartItem,
  GroceryProduct,
  PlatformCartBreakdown,
  PlatformId,
  PlatformOffer,
  ProductFilterOptions,
} from "@/types/product";

/**
 * Returns the cheapest in-stock offer for a product (falls back to cheapest overall if all are out of stock).
 */
export function getLowestOffer(offers: PlatformOffer[]): PlatformOffer | null {
  if (offers.length === 0) return null;
  const inStockOffers = offers.filter((o) => o.inStock);
  const pool = inStockOffers.length > 0 ? inStockOffers : offers;
  return pool.reduce((best, curr) => (curr.price < best.price ? curr : best), pool[0]);
}

/**
 * Computes maximum discount percentage across all in-stock offers for a product.
 */
export function getMaxDiscount(offers: PlatformOffer[]): number {
  const pool = offers.filter((o) => o.inStock);
  if (pool.length === 0) return 0;
  return Math.max(...pool.map((o) => o.discountPercent));
}

/**
 * Filters and sorts grocery products using search query, category, stock flag, and sort criteria.
 */
export function filterAndSortProducts(
  products: GroceryProduct[],
  options: ProductFilterOptions = {}
): GroceryProduct[] {
  const {
    query = "",
    category = "All",
    platformId = "all",
    sortBy = "lowest-price",
    inStockOnly = false,
  } = options;

  const q = query.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (category && category !== "All" && product.category !== category) {
      return false;
    }

    if (q) {
      const matchesText =
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q);
      if (!matchesText) return false;
    }

    if (platformId !== "all") {
      const offer = product.offers.find((o) => o.platformId === platformId);
      if (!offer || (inStockOnly && !offer.inStock)) return false;
    } else if (inStockOnly) {
      const anyInStock = product.offers.some((o) => o.inStock);
      if (!anyInStock) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const lowA = getLowestOffer(a.offers)?.price ?? Number.MAX_SAFE_INTEGER;
    const lowB = getLowestOffer(b.offers)?.price ?? Number.MAX_SAFE_INTEGER;

    switch (sortBy) {
      case "highest-price":
        return lowB - lowA;
      case "highest-discount":
        return getMaxDiscount(b.offers) - getMaxDiscount(a.offers);
      case "fastest-delivery": {
        const etaA = Math.min(...a.offers.filter((o) => o.inStock).map((o) => o.deliveryEtaMins), 999);
        const etaB = Math.min(...b.offers.filter((o) => o.inStock).map((o) => o.deliveryEtaMins), 999);
        return etaA - etaB;
      }
      case "lowest-price":
      default:
        return lowA - lowB;
    }
  });

  return sorted;
}

/**
 * Compares total cart cost across Blinkit, Zepto, and Swiggy Instamart plus smart split-cart savings.
 */
export function calculateCartComparison(
  cart: CartItem[],
  catalog: GroceryProduct[]
): CartComparisonSummary {
  const platformIds: PlatformId[] = ["blinkit", "zepto", "instamart"];
  const validItems = cart.filter((item) => item.quantity > 0);

  if (validItems.length === 0) {
    return {
      breakdowns: platformIds.map((pid) => ({
        platformId: pid,
        platformName: PLATFORMS[pid].name,
        subtotal: 0,
        deliveryFee: 0,
        total: 0,
        missingItems: [],
      })),
      bestSinglePlatform: null,
      smartSplitTotal: 0,
      maxSavings: 0,
    };
  }

  const breakdowns: PlatformCartBreakdown[] = platformIds.map((pid) => {
    let subtotal = 0;
    const missingItems: string[] = [];

    for (const item of validItems) {
      const product = catalog.find((p) => p.id === item.productId);
      if (!product) continue;
      const offer = product.offers.find((o) => o.platformId === pid && o.inStock);
      if (!offer) {
        missingItems.push(product.name);
      } else {
        subtotal += offer.price * item.quantity;
      }
    }

    const deliveryFee = subtotal > 0 ? PLATFORMS[pid].deliveryFee : 0;
    return {
      platformId: pid,
      platformName: PLATFORMS[pid].name,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      missingItems,
    };
  });

  const completePlatforms = breakdowns.filter((b) => b.missingItems.length === 0 && b.total > 0);
  const candidatePool = completePlatforms.length > 0 ? completePlatforms : breakdowns.filter((b) => b.total > 0);

  const bestSinglePlatform =
    candidatePool.length > 0
      ? candidatePool.reduce((best, curr) => (curr.total < best.total ? curr : best), candidatePool[0])
      : null;

  let smartSplitTotal = 0;
  for (const item of validItems) {
    const product = catalog.find((p) => p.id === item.productId);
    if (!product) continue;
    const lowest = getLowestOffer(product.offers);
    if (lowest) {
      smartSplitTotal += lowest.price * item.quantity;
    }
  }

  const maxTotal =
    candidatePool.length > 0 ? Math.max(...candidatePool.map((b) => b.total)) : 0;
  const maxSavings = bestSinglePlatform ? Math.max(0, maxTotal - bestSinglePlatform.total) : 0;

  return {
    breakdowns,
    bestSinglePlatform,
    smartSplitTotal,
    maxSavings,
  };
}
