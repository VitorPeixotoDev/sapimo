import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

neonConfig.fetchFunction = async (input: RequestInfo | URL, init?: RequestInit) => {
  const attempt = () => fetch(input, init);
  try {
    const response = await attempt();
    if (response.status < 500) return response;
  } catch {
    // A dropped fetch during a cold start is retried once below.
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
  return fetch(input, init);
};

const sql = neon(databaseUrl);

export const db = drizzle(sql, { schema });
