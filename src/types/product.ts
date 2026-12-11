export type PlatformId = "blinkit" | "zepto" | "instamart";

export interface PlatformMeta {
  id: PlatformId;
  name: string;
  accentHex: string;
  badgeClass: string;
  deliveryEtaMins: number;
  deliveryFee: number;
}

export interface PlatformOffer {
  platformId: PlatformId;
  price: number;
  mrp: number;
  discountPercent: number;
  inStock: boolean;
  deliveryEtaMins: number;
  lastUpdated: string;
}

export interface GroceryProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: "Dairy & Bakery" | "Staples & Grains" | "Cooking Oil & Ghee" | "Snacks & Instant" | "Beverages";
  unit: string;
  emoji: string;
  offers: PlatformOffer[];
}

export type SortOption = "lowest-price" | "highest-price" | "highest-discount" | "fastest-delivery";

export interface ProductFilterOptions {
  query?: string;
  category?: string;
  platformId?: PlatformId | "all";
  sortBy?: SortOption;
  inStockOnly?: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface PlatformCartBreakdown {
  platformId: PlatformId;
  platformName: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  missingItems: string[];
}

export interface CartComparisonSummary {
  breakdowns: PlatformCartBreakdown[];
  bestSinglePlatform: PlatformCartBreakdown | null;
  smartSplitTotal: number;
  maxSavings: number;
}
