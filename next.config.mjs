export default {
  devIndicators: false,
  poweredByHeader: false,
  env: { NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV || "" },
  async headers() {
    const privateHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      ...["/desk/:path*", "/api/:path*", "/book", "/my-bookings"].map(
        (source) => ({ source, headers: privateHeaders }),
      ),
    ];
  },
};
