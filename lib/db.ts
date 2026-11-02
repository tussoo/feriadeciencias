import mysql, { type Pool } from "mysql2/promise";
const dbGlobal = globalThis as unknown as { mendiaPool?: Pool };
export function getDb() {
  if (!process.env.DATABASE_URL) return null;
  if (!dbGlobal.mendiaPool) dbGlobal.mendiaPool = mysql.createPool({ uri: process.env.DATABASE_URL, connectionLimit: 5, charset: "utf8mb4" });
  return dbGlobal.mendiaPool;
}
