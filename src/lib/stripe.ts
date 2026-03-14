import Stripe from "stripe";

export function getStripeSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_TEST_SECRET_KEY;
  if (!key) {
    throw new Error("Missing STRIPE_SECRET_KEY (or STRIPE_TEST_SECRET_KEY)");
  }
  return key;
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("Missing STRIPE_WEBHOOK_SECRET");
  }
  return secret;
}

export function getStripeClient(): Stripe {
  return new Stripe(getStripeSecretKey());
}

export function getAppBaseUrl(reqUrl?: string): string {
  return (
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.WEBSITE_BASE_URL ||
    process.env.PUBLIC_ORIGIN ||
    process.env.VERCEL_URL ||
    (reqUrl ? new URL(reqUrl).origin : "http://localhost:3000")
  );
}
