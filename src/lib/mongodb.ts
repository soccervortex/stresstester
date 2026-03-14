import { Db, MongoClient } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
};

export function getMongoClientPromise(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Missing MONGODB_URI");
  }

  if (process.env.NODE_ENV === "development") {
    if (!globalForMongo._mongoClientPromise) {
      const client = new MongoClient(uri);
      globalForMongo._mongoClientPromise = client.connect();
    }
    return globalForMongo._mongoClientPromise;
  }

  const client = new MongoClient(uri);
  return client.connect();
}

function dbNameFromMongoUri(uri: string): string | undefined {
  try {
    const u = new URL(uri);
    const raw = (u.pathname ?? "").replace(/^\//, "").trim();
    return raw ? decodeURIComponent(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function getMongoDbName(): string | undefined {
  const explicit = process.env.MONGODB_DB_NAME?.trim();
  if (explicit) return explicit;
  const uri = process.env.MONGODB_URI;
  if (!uri) return undefined;
  return dbNameFromMongoUri(uri);
}

export async function getMongoDb(): Promise<Db> {
  const client = await getMongoClientPromise();
  const dbName = getMongoDbName();
  if (!dbName) {
    throw new Error("Missing MongoDB database name (set MONGODB_DB_NAME or include a database in MONGODB_URI)");
  }
  return client.db(dbName);
}

export default getMongoClientPromise;
