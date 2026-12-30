import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import { getServerEnv } from "./env";

const TOKEN_FORMAT_VERSION = "v1";
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;

function getEncryptionKey(): Buffer {
  const key = Buffer.from(getServerEnv().TOKEN_ENCRYPTION_KEY, "base64");

  if (key.length !== 32) {
    throw new Error("TOKEN_ENCRYPTION_KEY must decode to 32 bytes.");
  }

  return key;
}

export function encryptOAuthToken(plaintext: string, context: string): string {
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);

  cipher.setAAD(Buffer.from(context, "utf8"));

  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    TOKEN_FORMAT_VERSION,
    iv.toString("base64url"),
    authTag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decryptOAuthToken(payload: string, context: string): string {
  try {
    const parts = payload.split(".");

    if (parts.length !== 4) {
      throw new Error("Invalid token format.");
    }

    const [version, ivPart, authTagPart, ciphertextPart] = parts;

    if (version !== TOKEN_FORMAT_VERSION || !ivPart || !authTagPart || !ciphertextPart) {
      throw new Error("Unsupported token format.");
    }

    const iv = Buffer.from(ivPart, "base64url");
    const authTag = Buffer.from(authTagPart, "base64url");
    const ciphertext = Buffer.from(ciphertextPart, "base64url");

    if (iv.length !== IV_LENGTH_BYTES || authTag.length !== AUTH_TAG_LENGTH_BYTES) {
      throw new Error("Invalid token components.");
    }

    const decipher = createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);

    decipher.setAAD(Buffer.from(context, "utf8"));
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("Could not decrypt OAuth token.");
  }
}
