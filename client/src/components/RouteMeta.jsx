import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://dev-score-one.vercel.app';

// The indexable routes. Keep in step with public/sitemap.xml.
const PUBLIC_PAGES = {
  '/': {
    title: 'DevScore | Evidence-Based Developer Job Readiness Score',
    description:
      'DevScore compares the skills on your resume with evidence from your public GitHub repositories and gives you an explainable 0-100 job readiness score.',
  },
  '/signup': {
    title: 'Sign up | DevScore',
    description:
      'Create a DevScore account, connect GitHub, upload your resume and get an evidence-backed job readiness score.',
  },
  '/login': {
    title: 'Log in | DevScore',
    description: 'Log in to DevScore to view your skill evidence and job readiness score.',
  },
};

// Updates a <head> element, creating it first if index.html does not have it.
function setHead(tag, key, name, attr, value) {
  let el = document.head.querySelector(`${tag}[${key}="${name}"]`);
  if (!el) {
    el = document.createElement(tag);
    el.setAttribute(key, name);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

/**
 * Sets title, description, canonical and robots per route. index.html carries
 * the landing page's values for crawlers that do not run JavaScript.
 */
export default function RouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/';
    const page = PUBLIC_PAGES[path];
    const title = page ? page.title : 'DevScore';
    const description = (page || PUBLIC_PAGES['/']).description;
    const meta = (key, name, content) => setHead('meta', key, name, 'content', content);

    document.title = title;
    meta('name', 'description', description);
    meta('property', 'og:title', title);
    meta('property', 'og:description', description);
    meta('name', 'twitter:title', title);
    meta('name', 'twitter:description', description);
    // Dashboards, the OAuth callback and unknown URLs stay out of search results.
    meta('name', 'robots', page ? 'index, follow' : 'noindex, nofollow');

    if (page) {
      meta('property', 'og:url', `${SITE_URL}${path}`);
      setHead('link', 'rel', 'canonical', 'href', `${SITE_URL}${path}`);
    } else {
      document.head.querySelector('link[rel="canonical"]')?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
    }
  }, [pathname]);

  return null;
}
