export const BROKER_PIN = "2026";
export const COMMISSION_PERCENT = 3;

export const BROKER_PAYOUT_INFO = {
  momo: "MTN MoMo Rwanda: 0793064359 (Tuyishime Emmanuel)",
  bank: "USD Bank Wire / SWIFT: Equity Bank Rwanda — SWIFT: EQBLRWRW",
  digital: "Wise / Payoneer / USDT (TRC20): tuyishimeemmanuel2003@gmail.com",
};

export function calculateSplit(amountUsd: number) {
  const value = Number(amountUsd) || 0;
  const commission = Number(((value * COMMISSION_PERCENT) / 100).toFixed(2));
  const sellerNet = Number((value - commission).toFixed(2));
  return { value, commission, sellerNet };
}

export function maskContacts(text: string, unlocked: boolean) {
  if (unlocked) return text;
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[Email Hidden — 3% Fee Required]")
    .replace(/(https?:\/\/|www\.|wa\.me|t\.me)[^\s]*/gi, "[Link Hidden — Protected Room]")
    .replace(/(\+?\d[\d\s\-().]{6,}\d)/g, "[Phone Hidden — Broker Protection]");
}
