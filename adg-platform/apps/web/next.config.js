/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
  },
  images: {
    domains: ['adg-field-data.s3.eu-central-1.amazonaws.com'],
  },
}

module.exports = nextConfig
