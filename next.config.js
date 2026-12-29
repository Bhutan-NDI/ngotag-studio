/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: [
      'dev-org-logo.s3.ap-south-1.amazonaws.com',
      'qa-ngotag-organization-upload.s3.ap-southeast-1.amazonaws.com',
    ],
  },
  reactStrictMode: false,
  // Load crypto-js through Node instead of bundling it. Next loads every bundled
  // module once at startup, in no set order, and crypto-js needs its own order.
  serverExternalPackages: ['crypto-js'],
  transpilePackages: ['geist'],
}

module.exports = nextConfig
