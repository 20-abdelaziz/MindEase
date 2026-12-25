import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { env } from "./env";
import type { Vault } from "./crypto-core";

const folder = () => resolve(env().DATA_DIR, "recordings");
const pathOf = (key: string) => {
  if (!/^[0-9a-f-]{36}$/.test(key)) throw new Error("Bad storage key");
  return join(folder(), `${key}.bin`);
};
/** Files are encrypted before they touch the disk and have random names outside the web root. */
export async function storeAudio(vault: Vault, wav: Buffer) {
  const key = randomUUID();
  await mkdir(folder(), { recursive: true });
  await writeFile(pathOf(key), vault.lockBytes(wav, `audio:${key}`), { mode: 0o600 });
  return key;
}
export const loadAudio = async (vault: Vault, key: string) => vault.unlockBytes(await readFile(pathOf(key)), `audio:${key}`);
export const removeAudio = (keys: (string | null)[]) =>
  Promise.all(keys.filter((k): k is string => Boolean(k)).map((k) => rm(pathOf(k), { force: true })));
