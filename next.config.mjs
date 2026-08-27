/** @type {import('next').NextConfig} */

// Content-Security-Policy is intentionally in Report-Only mode: it logs anything that
// would be blocked (visible in the browser console / a report endpoint if you add one)
// without actually blocking it. Razorpay's checkout and Cloudinary's upload widget both
// load additional sub-resources dynamically at runtime that aren't visible from reading
// the source code alone, so a strict *enforcing* policy risks silently breaking a real
// payment or an image upload — which is worse than not having a CSP at all. Once you've
// clicked through a real booking payment and a gallery upload with the browser console
// open and confirmed there are no CSP violation warnings, this can be renamed from
// 'Content-Security-Policy-Report-Only' to 'Content-Security-Policy' to start enforcing it.
const csp = [
  "default-src 'self'",
  // 'unsafe-inline' is needed for the JSON-LD structured-data <script> on the homepage
  // and Next.js's own inline bootstrap scripts; both external scripts below are ones we
  // deliberately load (Razorpay checkout, Cloudinary's upload widget).
  "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://upload-widget.cloudinary.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://images.unsplash.com https://res.cloudinary.com https://*.razorpay.com",
  "font-src 'self' data:",
  // Razorpay's checkout communicates with its own API and may render its own iframes.
  "connect-src 'self' https://*.razorpay.com https://api.cloudinary.com",
  "frame-src https://*.razorpay.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
  async headers() {
    return [
      {
        // Applies to every route — these are all response headers, they can't affect
        // page behavior or break a payment flow the way a wrong CSP could.
        source: '/:path*',
        headers: [
          // Stops the site being embedded in an <iframe> on another domain (clickjacking).
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          // Stops the browser "guessing" a file's type from its content — blocks a class
          // of attack where an uploaded/served file is reinterpreted as executable script.
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Sends the full referrer to your own site, but only the origin (not the full
          // URL/path/query) to other sites — balances analytics usefulness with privacy.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // This site never needs camera/mic/location access from the browser — explicitly
          // denying it means an injected script couldn't request it even if one got through.
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // Tells browsers to only ever contact this site over HTTPS for the next 2 years,
          // including subdomains. Safe here since Render already serves everything over
          // HTTPS — this just stops a browser from ever trying plain HTTP in the first place.
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Content-Security-Policy-Report-Only', value: csp },
        ],
      },
    ];
  },
};

export default nextConfig;
