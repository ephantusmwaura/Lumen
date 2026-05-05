/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  assetPrefix: './',
  distDir: 'out',
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;