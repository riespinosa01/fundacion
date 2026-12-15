import "server-only";
/**
 * Cifrados para la tokenización (igual que deley, src/lib/billing/card-vault.ts):
 *
 * 1) cifrarTitularParaPayphone: AES-256-CBC con IV en cero y la clave del panel
 *    Payphone Developer (PAYPHONE_AES_KEY). Payphone lo exige en el campo cardHolder.
 * 2) cifrarParaBoveda / descifrarDeBoveda: AES-256-GCM con nonce aleatorio y NUESTRA clave
 *    (CARD_VAULT_KEY). Envuelve el token y el titular antes de guardarlos en la base.
 *    Se guarda como base64 de [nonce 12][tag 16][ciphertext].
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function clavePayphone(): Buffer {
  const raw = process.env.PAYPHONE_AES_KEY;
  if (!raw) throw new Error("PAYPHONE_AES_KEY no configurado");
  const key = Buffer.from(raw, "utf8");
  if (key.byteLength !== 32) throw new Error("PAYPHONE_AES_KEY debe tener 32 bytes");
  if (/^0+$/.test(raw)) throw new Error("PAYPHONE_AES_KEY es un placeholder");
  return key;
}

export function cifrarTitularParaPayphone(nombre: string): string {
  const cipher = createCipheriv("aes-256-cbc", clavePayphone(), Buffer.alloc(16, 0));
  return Buffer.concat([cipher.update(nombre, "utf8"), cipher.final()]).toString("base64");
}

function claveBoveda(): Buffer {
  const raw = process.env.CARD_VAULT_KEY;
  if (!raw) throw new Error("CARD_VAULT_KEY no configurado");
  const key = Buffer.from(raw, "base64");
  if (key.byteLength !== 32) throw new Error("CARD_VAULT_KEY debe ser 32 bytes en base64");
  return key;
}

export function cifrarParaBoveda(texto: string): string {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", claveBoveda(), nonce);
  const ct = Buffer.concat([cipher.update(texto, "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), ct]).toString("base64");
}

export function descifrarDeBoveda(b64: string): string {
  const blob = Buffer.from(b64, "base64");
  const decipher = createDecipheriv("aes-256-gcm", claveBoveda(), blob.subarray(0, 12));
  decipher.setAuthTag(blob.subarray(12, 28));
  return Buffer.concat([decipher.update(blob.subarray(28)), decipher.final()]).toString("utf8");
}
