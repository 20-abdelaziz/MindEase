import "server-only";
import { Prisma, PrismaClient } from "@prisma/client";

const store = globalThis as unknown as { mindeaseDb?: PrismaClient };
// Query text and parameters are never logged.
export const db = (store.mindeaseDb ??= new PrismaClient({ log: [] }));

export type Tx = Prisma.TransactionClient;
/** Runs private queries as one person. PostgreSQL itself hides everyone else's rows. */
export const asUser = <T>(userId: string, work: (tx: Tx) => Promise<T>) =>
  db.$transaction(async (tx) => {
    await tx.$executeRaw`select set_config('app.user_id', ${userId}, true)`;
    return work(tx);
  }, { maxWait: 10_000, timeout: 20_000 });
