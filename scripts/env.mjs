// Loads .env for the maintenance scripts without printing any value.
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
