import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { keyedHash, newToken, newWrappedKey, vaultFor } from "@/lib/crypto-core";

const master = randomBytes(32);
const vault = (id: string, key = newWrappedKey(master, id)) => vaultFor(master, id, key);
describe("encryption", () => {
  it("round-trips text and bytes, and never repeats a ciphertext", () => {
    const v = vault("a");
    const one = v.lock("أهلا, I feel low", "message");
    expect(v.unlock(one, "message")).toBe("أهلا, I feel low");
    expect(one).not.toBe(v.lock("أهلا, I feel low", "message"));
    expect(Buffer.from(one, "base64").includes("feel low")).toBe(false);
    expect(v.unlockBytes(v.lockBytes(Buffer.from([1, 2, 3]), "audio"), "audio")).toEqual(Buffer.from([1, 2, 3]));
  });
  it("refuses another person's key, another field and a changed byte", () => {
    const [a, b] = [vault("a"), vault("b")];
    const sealed = a.lock("private", "message");
    expect(() => b.unlock(sealed, "message")).toThrow();
    expect(() => a.unlock(sealed, "note")).toThrow();
    const bytes = Buffer.from(sealed, "base64");
    bytes[bytes.length - 1] ^= 1;
    expect(() => a.unlock(bytes.toString("base64"), "message")).toThrow();
  });
  it("will not open a wrapped key for a different user or master", () => {
    const wrapped = newWrappedKey(master, "a");
    expect(() => vaultFor(master, "b", wrapped)).toThrow();
    expect(() => vaultFor(randomBytes(32), "a", wrapped)).toThrow();
  });
  it("makes unguessable tokens and purpose-bound hashes", () => {
    expect(newToken()).toHaveLength(43);
    expect(keyedHash(master, "session", "x")).not.toBe(keyedHash(master, "reset", "x"));
  });
});
