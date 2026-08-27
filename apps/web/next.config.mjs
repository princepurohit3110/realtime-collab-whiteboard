/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@collab/shared'],
  webpack: (config) => {
    config.externals = [...(config.externals || []), { canvas: 'canvas' }];
    return config;
  },
};

export default nextConfig;
