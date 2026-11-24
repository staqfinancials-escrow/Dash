import { beforeEach, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "./crypto";

const TEST_KEY = Buffer.from("a".repeat(32)).toString("base64");

describe("encryptSecret / decryptSecret", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = TEST_KEY;
  });

  it("round-trips a secret", () => {
    const token = "1//0gExampleRefreshToken";
    expect(decryptSecret(encryptSecret(token))).toBe(token);
  });

  it("produces different ciphertext each time (random IV)", () => {
    const token = "same-token";
    expect(encryptSecret(token)).not.toBe(encryptSecret(token));
  });

  it("throws if ENCRYPTION_KEY is missing", () => {
    delete process.env.ENCRYPTION_KEY;
    expect(() => encryptSecret("x")).toThrow(/ENCRYPTION_KEY/);
  });

  it("throws if ciphertext was tampered with", () => {
    const encrypted = encryptSecret("sensitive");
    const tampered = encrypted.slice(0, -4) + "abcd";
    expect(() => decryptSecret(tampered)).toThrow();
  });
});
