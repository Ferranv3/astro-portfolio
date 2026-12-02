import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwind from "@astrojs/tailwind";
import vercel from "@astrojs/vercel/serverless";

import react from "@astrojs/react";

export default defineConfig({
  site: 'https://ferranv3.com/',
  integrations: [mdx(), sitemap(), tailwind(), react()],
  prefetch: true,
  output: "server",
  adapter: vercel({
    // Chromium for /[lang]/cv.pdf: loaded from these files by path, which the
    // file tracer can't see.
    includeFiles: [
      "./node_modules/@sparticuz/chromium/bin/chromium.br",
      "./node_modules/@sparticuz/chromium/bin/al2023.tar.br",
      "./node_modules/@sparticuz/chromium/bin/fonts.tar.br",
      "./node_modules/@sparticuz/chromium/bin/swiftshader.tar.br",
    ],
  }),
  vite: {
    // Must stay external so it finds its binaries next to its own code.
    ssr: { external: ["@sparticuz/chromium"] },
  },
});