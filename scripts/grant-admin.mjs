// node scripts/grant-admin.mjs person@example.com
// Admins see totals and the audit log. No role can read anyone's content.
import "./env.mjs";
import { PrismaClient } from "@prisma/client";
const email = process.argv[2]?.trim().toLowerCase();
if (!email) { console.error("Usage: npm run admin:grant -- person@example.com"); process.exit(1); }
const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_DATABASE_URL });
const { count } = await db.user.updateMany({ where: { email }, data: { role: "ADMIN" } });
console.log(count ? "Done." : "No account with that email.");
await db.$disconnect();
