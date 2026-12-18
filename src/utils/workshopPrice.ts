import type { BillingAvailability } from "../types/analytics.types";

export function workshopPrice(offer: BillingAvailability["workshop"], currency: "RUB" | "USD") {
  if (offer?.days !== 30) return null;
  if (currency === "RUB" && offer.rub === 249) return "249 ₽";
  if (currency === "USD" && offer.usd === 5) return "$5";
  return null;
}
