/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/dashboard/audio/:path*',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'require-corp',
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.NEXT_PUBLIC_BACKEND_ORIGIN || "http://localhost:8000"}/api/:path*`,
      },
      {
        source: "/__clerk/:path*",
        destination: "https://careful-sheep-70.clerk.accounts.dev/:path*",
      },
    ];
  },
};
export default nextConfig;
