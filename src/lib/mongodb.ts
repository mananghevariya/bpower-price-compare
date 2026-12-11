import { Db, MongoClient } from "mongodb";

declare global {
  var _mongoClientPromisePriceCompare: Promise<MongoClient> | undefined;
}

const DB_NAME = process.env.MONGODB_DB || "bpower_quickcart";

/**
 * Returns a connected MongoDB Db instance when MONGODB_URI is configured,
 * or null to allow graceful in-memory fallback in local/test builds.
 */
export async function getDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;

  if (!globalThis._mongoClientPromisePriceCompare) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    globalThis._mongoClientPromisePriceCompare = client.connect();
  }

  const client = await globalThis._mongoClientPromisePriceCompare;
  return client.db(DB_NAME);
}
