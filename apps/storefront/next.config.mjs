import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The Docker image (apps/storefront/Dockerfile) sets NEXT_OUTPUT=standalone:
// Next then emits a self-contained server with only the files it needs,
// traced from the monorepo root. Other builds are unchanged.
const standaloneOutput =
  process.env.NEXT_OUTPUT === 'standalone'
    ? {
        output: 'standalone',
        outputFileTracingRoot: join(dirname(fileURLToPath(import.meta.url)), '../..'),
      }
    : {};

// Product photos uploaded via the admin's drag-and-drop media feature are
// served straight off the API at `/uploads/products/...` (apps/api/src/main.ts's
// `useStaticAssets`), so next/image needs that same origin allow-listed —
// otherwise it throws "Invalid src prop ... hostname is not configured" and
// crashes the product detail page for every product with an uploaded photo.
// The homepage's Instagram pictures come off the API too, under its base
// path (`.../v1/storefront/instagram/media/...`).
// Derived from NEXT_PUBLIC_API_URL rather than hardcoded so it tracks
// whatever origin the API actually runs at (dev, staging, prod) automatically.
function apiRemotePatterns() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return [];
  const { protocol, hostname, port, pathname } = new URL(apiUrl);
  const origin = {
    protocol: protocol.replace(':', ''),
    hostname,
    ...(port ? { port } : {}),
  };
  const apiPath = pathname.replace(/\/+$/, '');
  return [
    { ...origin, pathname: '/uploads/**' },
    { ...origin, pathname: `${apiPath}/storefront/instagram/media/**` },
  ];
}

/**
 * Security headers for every response (security review, Dec 2026). The
 * Content-Security-Policy is only sent by production builds — `next dev`
 * needs eval and a websocket for hot reload. Next's App Router writes
 * small inline scripts and styles, so script-src/style-src keep
 * 'unsafe-inline'; what the policy does stop is scripts loaded from any
 * other site, plugins, <base> hijacking, forms posting elsewhere, and
 * this site being framed by another (clickjacking).
 */
function securityHeaders() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  const api = apiUrl ? ` ${new URL(apiUrl).origin}` : '';
  const contentSecurityPolicy = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https:${api}`,
    "font-src 'self' data:",
    `connect-src 'self'${api}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
  return [
    ...(process.env.NODE_ENV === 'production'
      ? [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        ]
      : []),
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=()',
    },
  ];
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...standaloneOutput,
  reactStrictMode: true,
  // @za/ui ships raw TSX (no build step) so its 'use client' directives
  // are compiled by Next's own SWC pipeline, not pre-processed by tsc
  // (which inserts a "use strict" prologue before 'use client', breaking
  // Next's directive detection — see the Epic 1 compliance report).
  transpilePackages: ['@za/ui'],
  // No "X-Powered-By: Next.js" — it only helps someone pick exploits.
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders() }];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      // Dev/seed data placeholder domain (apps/api/prisma/seed.ts) — the
      // bytes don't actually resolve, but next/image still needs the
      // host allow-listed or it refuses to render the <Image> at all
      // (ADR 0022 §8).
      {
        protocol: 'https',
        hostname: 'images.za-store.local',
      },
      ...apiRemotePatterns(),
    ],
  },
};

export default nextConfig;
