import { PrismaClient } from "./generated/client"; 
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // This tells the driver to accept self-signed certs
  }
});

const adapter = new PrismaPg(pool);

// This exports the client for use in your .js files
// prisma.ts
const prisma = new PrismaClient({ adapter });
export default prisma; // Add the 'default' keyword here