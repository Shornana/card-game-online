import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
export const db = new PrismaClient({ adapter });

export async function connectToDB() {
    try {
        await db.$connect();
        console.log("[database]: connected!");
    } catch (err) {
        console.log("[database]: connection error: ", err);
        await db.$disconnect();
    }
}