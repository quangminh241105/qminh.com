import { cookies, headers } from "next/headers";

const encoder = new TextEncoder();
export const SESSION_COOKIE_NAME = "admin_session";

export function timingSafeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

export function isValidAdminApiKey(value: string | null | undefined): boolean {
  const candidate = value?.trim();
  const expected = getAdminApiKey();
  return Boolean(candidate && expected && timingSafeEqual(candidate, expected));
}

// There are deliberately no built-in defaults: this repository is public, so a
// fallback value would be a working credential. Missing config disables admin.
function getSessionSecret(): string | undefined {
  return process.env.ADMIN_SESSION_SECRET?.trim() || undefined;
}

function getAdminApiKey(): string | undefined {
  return process.env.ADMIN_API_KEY?.trim() || undefined;
}

export function isAdminAuthConfigured(): boolean {
  return Boolean(getSessionSecret() && getAdminApiKey());
}

export async function signSession(payload: Record<string, unknown>, secret = getSessionSecret()): Promise<string> {
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured.");

  const dataString = JSON.stringify({
    ...payload,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  });

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const payloadBase64 = Buffer.from(dataString).toString("base64url");
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadBase64));
  const signatureBase64 = Buffer.from(signatureBuffer).toString("base64url");

  return `${payloadBase64}.${signatureBase64}`;
}

export async function verifySession(
  token: string | undefined | null,
  secret = getSessionSecret()
): Promise<Record<string, unknown> | null> {
  try {
    if (!token || !secret) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payloadBase64, signatureBase64] = parts;

    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const signatureBuffer = Buffer.from(signatureBase64, "base64url");
    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBuffer,
      encoder.encode(payloadBase64)
    );

    if (!isValid) return null;

    const decoded = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf-8"));
    if (decoded.exp && Date.now() > decoded.exp) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export async function isValidAdminSessionToken(token: string | undefined | null): Promise<boolean> {
  const session = await verifySession(token);
  return session?.role === "admin";
}

export async function isAuthenticatedAdmin(): Promise<boolean> {
  // Keep cookie and header checks isolated. A failure reading one request
  // primitive must not prevent the other valid credential from being checked.
  try {
    const cookieStore = await cookies();
    if (await isValidAdminSessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value)) {
      return true;
    }
  } catch {
    // Continue to the header credential path.
  }

  try {
    const headerList = await headers();
    const authHeader = headerList.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;
    return isValidAdminApiKey(bearerToken) || isValidAdminApiKey(headerList.get("x-admin-key"));
  } catch {
    return false;
  }
}

export function verifyAdminPassword(password: string): boolean {
  return isValidAdminApiKey(password);
}
