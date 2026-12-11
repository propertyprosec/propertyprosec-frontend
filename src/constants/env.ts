const isProduction = process.env.NODE_ENV === "production";

const isLocalUrl = (url?: string) =>
  !url || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(url);

const frontendUrl = isProduction
  ? (!isLocalUrl(process.env.NEXT_PUBLIC_FRONTEND_URL)
      ? process.env.NEXT_PUBLIC_FRONTEND_URL
      : undefined) ||
    (typeof window !== "undefined"
      ? window.location.origin
      : "https://propertyprosec.com")
  : process.env.NEXT_PUBLIC_FRONTEND_URL ||
    (typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000");

function getPaymentCallbackUrl(type?: string): string {
  const baseUrl = (
    (typeof window !== "undefined" ? window.location.origin : frontendUrl) ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  return `${baseUrl}/verify${query}`;
}

const apiBaseUrl = isProduction
  ? !isLocalUrl(process.env.NEXT_PUBLIC_PRO_SEC_URL)
    ? process.env.NEXT_PUBLIC_PRO_SEC_URL!
    : "https://api.propertyprosec.com/api/v1"
  : process.env.NEXT_PUBLIC_PRO_SEC_URL || "http://localhost:3333/api/v1";

const nextAuthUrl = isProduction
  ? !isLocalUrl(process.env.NEXTAUTH_URL)
    ? process.env.NEXTAUTH_URL!
    : "https://propertyprosec.com"
  : process.env.NEXTAUTH_URL;

const googleCallbackUrl = isProduction
  ? !isLocalUrl(process.env.NEXT_PUBLIC_GOOGLE_CALLBACK_URL)
    ? process.env.NEXT_PUBLIC_GOOGLE_CALLBACK_URL!
    : "https://propertyprosec.com/auth/google/callback"
  : process.env.NEXT_PUBLIC_GOOGLE_CALLBACK_URL;

export {
  apiBaseUrl,
  nextAuthUrl,
  googleCallbackUrl,
  frontendUrl,
  getPaymentCallbackUrl,
};
