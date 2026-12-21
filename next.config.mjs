import path from 'node:path';
import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  experimental: {
    globalNotFound: true,
    inlineCss: true,
  },
  webpack(webpackConfig, { webpack }) {
    webpackConfig.plugins.push(
      new webpack.NormalModuleReplacementPlugin(
        /^fumadocs-mdx:collections\/(.+)$/,
        resource => {
          const target = resource.request.replace(
            /^fumadocs-mdx:collections\//,
            '',
          );
          resource.request = path.resolve(process.cwd(), '.source', target);
        },
      ),
    );
    return webpackConfig;
  },
};

export default withMDX(config);
