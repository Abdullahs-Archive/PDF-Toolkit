/** @type {import('next').NextConfig} */
const nextConfig = {
  // Firebase Hosting serves static files.
  // "output: export" tells Next.js to generate a static /out folder
  // instead of a Node.js server.
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    return config;
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  },
};

module.exports = nextConfig;
