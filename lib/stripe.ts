import Stripe from "stripe";
import { requireEnv, serverEnv } from "./env";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;
  const { STRIPE_SECRET_KEY } = requireEnv("STRIPE_SECRET_KEY");
  _stripe = new Stripe(STRIPE_SECRET_KEY, {
    apiVersion: "2025-09-30.clover",
    typescript: true,
    appInfo: { name: "PropFirmWatch", version: "0.1.0" },
  });
  return _stripe;
}

/** Maps a Stripe price ID back to our tier enum. */
export function priceIdToTier(priceId: string | null | undefined): "trader" | "pro" | null {
  if (!priceId) return null;
  if (priceId === serverEnv.STRIPE_PRICE_TRADER) return "trader";
  if (priceId === serverEnv.STRIPE_PRICE_PRO) return "pro";
  return null;
}

export function tierToPriceId(tier: "trader" | "pro"): string | undefined {
  return tier === "trader" ? serverEnv.STRIPE_PRICE_TRADER : serverEnv.STRIPE_PRICE_PRO;
}
