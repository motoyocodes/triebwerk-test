import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import dotenv from "dotenv";

dotenv.config();

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("Missing required environment variable: DATABASE_URL");
}

const adapter = new PrismaLibSql({ url });

const prisma = new PrismaClient({ adapter });

export default prisma;
