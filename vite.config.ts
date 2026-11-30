import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const PAGE_URL = 'https://pernekshetra.com/contactus/routemap/';
const DESCRIPTION =
  'Interactive route map to Shree Perne Muchilot Bhagavathi Kshetra, Kumbla, Kasaragod, with distances and routes from Mangalore, Kasaragod, Puttur, Mysore and Bangalore.';

/** Placed at the end of <head>: <meta charset> must stay near the top of the page */
const TAGS: Omit<HtmlTagDescriptor, 'injectTo'>[] = [
  { tag: 'meta', attrs: { name: 'description', content: DESCRIPTION } },
  { tag: 'link', attrs: { rel: 'canonical', href: PAGE_URL } },
  { tag: 'link', attrs: { rel: 'icon', type: 'image/png', href: '/favicon.png' } },
  { tag: 'meta', attrs: { property: 'og:title', content: 'Route map - Perne' } },
  { tag: 'meta', attrs: { property: 'og:description', content: DESCRIPTION } },
  { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
  { tag: 'meta', attrs: { property: 'og:site_name', content: 'Perne Kshetra' } },
  { tag: 'meta', attrs: { property: 'og:url', content: PAGE_URL } },
  { tag: 'meta', attrs: { property: 'og:image', content: 'https://pernekshetra.com/kaliyata.png' } },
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
