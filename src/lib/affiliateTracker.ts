const AFFILIATE_STORAGE_KEY = "prosec_affiliate_ref";
const ATTRIBUTION_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface StoredAffiliateRef {
  affiliateId: string;
  savedAt: number;
}

export function captureAffiliateFromUrl(): string | null {
  if (typeof window === "undefined") return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const affFromUrl = params.get("aff")?.trim();

    if (affFromUrl) {
      const payload: StoredAffiliateRef = {
        affiliateId: affFromUrl,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(AFFILIATE_STORAGE_KEY, JSON.stringify(payload));
      return affFromUrl;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }

  return getStoredAffiliateId();
}

export function getStoredAffiliateId(currentUserId?: string): string | null {
  if (typeof window === "undefined") return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const affFromUrl = params.get("aff")?.trim();
    if (affFromUrl) {
      if (currentUserId && affFromUrl === currentUserId) {
        return null;
      }
      return affFromUrl;
    }

    const raw = window.localStorage.getItem(AFFILIATE_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as StoredAffiliateRef;
    if (!parsed?.affiliateId || !parsed?.savedAt) return null;

    if (Date.now() - parsed.savedAt > ATTRIBUTION_WINDOW_MS) {
      window.localStorage.removeItem(AFFILIATE_STORAGE_KEY);
      return null;
    }

    if (currentUserId && parsed.affiliateId === currentUserId) {
      return null;
    }

    return parsed.affiliateId;
  } catch {
    return null;
  }
}

export function calculateExpectedAffiliateCommission(
  price?: number | string,
  _categoryName?: string | null,
  explicitCommission?: number
): { amount: number; ratePercent: number } {
  const numericPrice = Number(price || 0);
  const rate = 0.025;
  const ratePercent = 2.5;

  if (typeof explicitCommission === "number" && explicitCommission > 0) {
    return { amount: explicitCommission, ratePercent };
  }

  return {
    amount: numericPrice * rate,
    ratePercent,
  };
}
