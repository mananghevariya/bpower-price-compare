import { describe, expect, it } from "vitest";
import { INITIAL_PRODUCTS } from "../data/catalog";
import {
  calculateCartComparison,
  filterAndSortProducts,
  getLowestOffer,
  getMaxDiscount,
} from "../lib/priceEngine";

describe("QuickCart Price Comparison Engine", () => {
  it("picks the lowest in-stock price and ignores cheaper out-of-stock offers", () => {
    const lowest = getLowestOffer([
      { platformId: "blinkit", price: 14, mrp: 15, discountPercent: 7, inStock: true, deliveryEtaMins: 9, lastUpdated: "" },
      { platformId: "zepto", price: 15, mrp: 15, discountPercent: 0, inStock: true, deliveryEtaMins: 11, lastUpdated: "" },
      { platformId: "instamart", price: 12, mrp: 15, discountPercent: 20, inStock: false, deliveryEtaMins: 14, lastUpdated: "" },
    ]);
    expect(lowest?.platformId).toBe("blinkit");
    expect(lowest?.price).toBe(14);
  });

  it("returns null for empty offer lists and computes max in-stock discount", () => {
    expect(getLowestOffer([])).toBeNull();
    const milk = INITIAL_PRODUCTS.find((p) => p.id === "prod-amul-milk")!;
    expect(getMaxDiscount(milk.offers)).toBe(9);
  });

  it("filters by search query, category, and sorts by lowest price", () => {
    const attaOnly = filterAndSortProducts(INITIAL_PRODUCTS, { query: "aashirvaad" });
    expect(attaOnly).toHaveLength(1);
    expect(attaOnly[0].id).toBe("prod-aashirvaad-atta");

    const sortedAsc = filterAndSortProducts(INITIAL_PRODUCTS, { sortBy: "lowest-price" });
    const firstPrice = getLowestOffer(sortedAsc[0].offers)!.price;
    const lastPrice = getLowestOffer(sortedAsc[sortedAsc.length - 1].offers)!.price;
    expect(firstPrice).toBeLessThanOrEqual(lastPrice);
  });

  it("calculates single-platform cart totals and smart split savings accurately", () => {
    const summary = calculateCartComparison(
      [
        { productId: "prod-amul-milk", quantity: 2 }, // Blinkit 68, Zepto 64, Instamart 68
        { productId: "prod-tata-salt", quantity: 1 }, // Blinkit 28, Zepto 26, Instamart 28
      ],
      INITIAL_PRODUCTS
    );

    const zepto = summary.breakdowns.find((b) => b.platformId === "zepto")!;
    expect(zepto.subtotal).toBe(90);
    expect(zepto.deliveryFee).toBe(15);
    expect(zepto.total).toBe(105);
    expect(summary.bestSinglePlatform?.platformId).toBe("zepto");
    expect(summary.smartSplitTotal).toBe(90);
    expect(summary.maxSavings).toBe(11); // Instamart 96+20=116 vs Zepto 105
  });

  it("handles empty cart gracefully", () => {
    const empty = calculateCartComparison([], INITIAL_PRODUCTS);
    expect(empty.bestSinglePlatform).toBeNull();
    expect(empty.smartSplitTotal).toBe(0);
    expect(empty.maxSavings).toBe(0);
  });
});
