import { api, json } from "@/lib/api";
import { adminOverview } from "@/lib/admin";
export const GET = api({ admin: true }, async () => json(await adminOverview()));
