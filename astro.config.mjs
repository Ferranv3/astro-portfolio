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
    // /[lang]/CV_FerranHernandez.pdf needs ~7 s warm and ~13 s on a cold
    // start (Chromium is unpacked to /tmp); the old 10 s default cut it off.
    maxDuration: 60,
    // Chromium for that route: loaded from these files by path, which the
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