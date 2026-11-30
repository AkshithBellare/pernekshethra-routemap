import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Placed at the end of <head>: <meta charset> must stay near the top of the page */
const TAGS: Omit<HtmlTagDescriptor, 'injectTo'>[] = [
  // The contact page is the page for search engines. This one is its map.
  { tag: 'meta', attrs: { name: 'robots', content: 'noindex' } },
  { tag: 'link', attrs: { rel: 'icon', type: 'image/png', href: '/favicon.png' } },
  {
    // Inside the contact page's iframe the visit is already counted by that page
    tag: 'script',
    children:
      'if(window.self===window.top){var s=document.createElement("script");s.src="/js/analytics.js";s.async=true;document.head.appendChild(s)}',
  },
];

/** Adds the tags every pernekshetra.com page has. Used by `npm run build:site` only. */
function siteTags(): Plugin {
  return {
    name: 'site-tags',
    transformIndexHtml: {
      order: 'post',
      handler: () => TAGS.map((tag) => ({ ...tag, injectTo: 'head' as const })),
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'site' ? [siteTags()] : [])],
  base: './',
}));
