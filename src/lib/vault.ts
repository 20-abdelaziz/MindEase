import "server-only";
import { env } from "./env";
import * as core from "./crypto-core";

const master = () => Buffer.from(env().MASTER_KEY, "base64");
export const vault = (user: { id: string; dataKey: string }) => core.vaultFor(master(), user.id, user.dataKey);
export const createDataKey = (userId: string) => core.newWrappedKey(master(), userId);
export const hashOf = (purpose: string, value: string) => core.keyedHash(Buffer.from(env().HASH_KEY, "base64"), purpose, value);
export { newToken } from "./crypto-core";
