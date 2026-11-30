import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:3001";
const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy: дозволені лише сторонні сервіси, які ми вбудовуємо —
 * Google Identity Services (кнопка входу) і Cloudflare Turnstile (перевірка на бота).
 * 'unsafe-inline' для скриптів лишається, бо Next.js вставляє inline bootstrap-скрипти
 * (CSP з nonce змусила б кожну сторінку рендеритися динамічно).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://accounts.google.com/gsi/client https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self'",
  `connect-src 'self' https://accounts.google.com/gsi/${isDev ? " ws:" : ""}`,
  "frame-src https://accounts.google.com/gsi/ https://challenges.cloudflare.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // Попап входу Google має повідомляти результат цьому вікну.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  // Демо-казино не повинно потрапляти в пошук.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Браузер ходить на той самий origin (/api/*), тож cookie сесії — first-party, без CORS.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
