import { MongoClient, type Db } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const client = new MongoClient(uri);

type MongoGlobal = typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
};

const mongoGlobal = globalThis as MongoGlobal;
const clientPromise = mongoGlobal.mongoClientPromise ?? client.connect();

if (process.env.NODE_ENV !== 'production') {
  mongoGlobal.mongoClientPromise = clientPromise;
}

export async function getDatabase(): Promise<Db> {
  const connectedClient = await clientPromise;
  return connectedClient.db(process.env.MONGODB_DB_NAME || 'FBG');
}
