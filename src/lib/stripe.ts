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
  return new Stripe(getStripeSecretKey(), {
    apiVersion: "2025-02-24-preview" as Stripe.StripeConfig["apiVersion"],
  });
}

export const PLANS = {
  FREE: {
    id: "free",
    name: "Free",
    price: 0,
    concurrencyLimit: 50,
    durationLimit: 60,
    features: ["50 Virtual Users", "60s Duration", "Single Region", "Basic Analytics"],
  },
  PRO: {
    id: "pro",
    name: "Pro",
    price: 49,
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    concurrencyLimit: 500,
    durationLimit: 300,
    features: ["500 Virtual Users", "300s Duration", "Multi-Region", "API Access", "Priority Support"],
  },
  ENTERPRISE: {
    id: "enterprise",
    name: "Enterprise",
    price: 199,
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    concurrencyLimit: 5000,
    durationLimit: 3600,
    features: ["5000+ Virtual Users", "Unlimited Duration", "Global Infrastructure", "Custom Reporting", "Dedicated Account Manager"],
  },
};

export function getAppBaseUrl(reqUrl?: string): string {
  return (
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.WEBSITE_BASE_URL ||
    process.env.PUBLIC_ORIGIN ||
    process.env.VERCEL_URL ||
    (reqUrl ? new URL(reqUrl).origin : "http://localhost:3000")
  );
}
