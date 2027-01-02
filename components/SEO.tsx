import React, { useEffect } from 'react';
import { PERSONAL_INFO } from '../constants';
import type { CaseStudy } from '../types';
import type { ProvenanceDoc } from './provenance/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SchemaObject = Record<string, any>;

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  type?: 'website' | 'article' | 'profile';
  url?: string;
  keywords?: string[];
  structuredData?: SchemaObject[];
}

/** Reusable Person schema for use across pages */
export const getPersonSchema = (url = 'https://tyvick.com'): SchemaObject => ({
  '@type': 'Person',
  '@id': 'https://tyvick.com/#person',
  name: PERSONAL_INFO.name,
  url,
  image: `https://tyvick.com${PERSONAL_INFO.photo}`,
  description: `${PERSONAL_INFO.title} for Growth at ${PERSONAL_INFO.company}, previously at Amazon Fire TV and Twitch. Turns complex data into actionable product strategies and brings technical and non-technical teams together to ship features that drive measurable growth.`,
  jobTitle: `${PERSONAL_INFO.title}, Growth`,
  email: PERSONAL_INFO.email,
  sameAs: [PERSONAL_INFO.linkedin, PERSONAL_INFO.x],
  worksFor: {
    '@type': 'Organization',
    name: PERSONAL_INFO.company,
    url: 'https://discord.com',
  },
  alumniOf: [
    { '@type': 'Organization', name: 'Amazon', url: 'https://www.amazon.com' },
    { '@type': 'Organization', name: 'Twitch', url: 'https://www.twitch.tv' },
  ],
  hasOccupation: {
    '@type': 'Occupation',
    name: `${PERSONAL_INFO.title}, Growth`,
    skills: 'Product Management, Growth Strategy, Customer Lifecycle, Video Streaming, Creator Economy, Data Analysis, Cross-functional Leadership',
  },
  knowsAbout: [
    'Product Management',
    'Growth Strategy',
    'Customer Lifecycle',
    'Video Streaming',
    'Creator Economy',
    'Data Analysis',
    'Cross-functional Leadership',
  ],
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': url,
  },
});

/** Reusable WebSite schema */
export const getWebSiteSchema = (): SchemaObject => ({
  '@type': 'WebSite',
  '@id': 'https://tyvick.com/#website',
  url: 'https://tyvick.com',
  name: `${PERSONAL_INFO.name} - Portfolio`,
  description: PERSONAL_INFO.valueProp,
  publisher: { '@id': 'https://tyvick.com/#person' },
});

/** Helper to build a BreadcrumbList schema */
export const getBreadcrumbSchema = (
  items: { name: string; url: string }[]
): SchemaObject => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

export const SITE_URL = 'https://tyvick.com';

export const caseStudyUrl = (caseStudy: CaseStudy): string =>
  `${SITE_URL}/case-study/${caseStudy.slug}`;

export const caseStudyPageTitle = (caseStudy: CaseStudy): string =>
  caseStudy.pageTitle ?? `${caseStudy.title} | Case Study by ${PERSONAL_INFO.name}`;

export const WRITING_URL = `${SITE_URL}/writing`;

export const WRITING_DESCRIPTION =
  'Essays published with their full revision history: the prompt, every draft, redlines, and where the human intervened.';

/** JSON-LD graph for the Writing page. Shared by the page and the prerender
    script, like getCaseStudySchemas below. */
export const getEssaySchemas = (essay: ProvenanceDoc): SchemaObject[] => {
  const author = {
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: PERSONAL_INFO.name,
    url: SITE_URL,
  };
  return [
    {
      '@type': 'Article',
      '@id': `${WRITING_URL}#article`,
      headline: essay.meta.title,
      description: WRITING_DESCRIPTION,
      image: [`${SITE_URL}/images/avatar.png`],
      url: WRITING_URL,
      datePublished: essay.meta.datePublished,
      author,
      publisher: author,
      mainEntityOfPage: { '@type': 'WebPage', '@id': WRITING_URL },
      isPartOf: { '@id': `${SITE_URL}/#website` },
      articleSection: 'Essay',
      inLanguage: 'en-US',
      citation: Object.values(essay.sources).flatMap((s) => (s.url ? [s.url] : [])),
    },
    getBreadcrumbSchema([
      { name: 'Home', url: `${SITE_URL}/` },
      { name: 'Writing', url: WRITING_URL },
    ]),
    getPersonSchema(),
    getWebSiteSchema(),
  ];
};

/** Visible words in a case study body, for the Article schema's wordCount. */
const countCaseStudyWords = (cs: CaseStudy): number =>
  [
    cs.title,
    cs.subtitle,
    cs.overview,
    cs.problem,
    ...cs.approach,
    ...cs.challenges,
    ...cs.results.flatMap((r) => [r.metric, r.description]),
  ]
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;

/**
 * The full JSON-LD graph for a case study page: Article + BreadcrumbList,
 * plus the Person and WebSite nodes they reference. Used both by the page at
 * runtime and by scripts/prerender.mjs at build time, so the static HTML and
 * the hydrated page always carry identical structured data.
 */
export const getCaseStudySchemas = (caseStudy: CaseStudy): SchemaObject[] => {
  const url = caseStudyUrl(caseStudy);
  const author = {
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: PERSONAL_INFO.name,
    url: SITE_URL,
  };
  return [
    {
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: caseStudy.title,
      alternativeHeadline: caseStudy.subtitle,
      description: caseStudy.metaDescription,
      image: [`${SITE_URL}${caseStudy.heroImage}`],
      url,
      datePublished: caseStudy.datePublished,
      dateModified: caseStudy.dateModified,
      author,
      publisher: author,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      isPartOf: { '@id': `${SITE_URL}/#website` },
      articleSection: 'Case Study',
      inLanguage: 'en-US',
      wordCount: countCaseStudyWords(caseStudy),
      keywords: [caseStudy.company, ...caseStudy.tags].join(', '),
      about: {
        '@type': 'Organization',
        name: caseStudy.company,
      },
    },
    getBreadcrumbSchema([
      { name: 'Home', url: `${SITE_URL}/` },
      { name: 'Case Studies', url: `${SITE_URL}/#work` },
      { name: caseStudy.title, url },
    ]),
    getPersonSchema(),
    getWebSiteSchema(),
  ];
};

const SEO: React.FC<SEOProps> = ({
  title = PERSONAL_INFO.seoTitle,
  description = PERSONAL_INFO.seoDescription,
  image = '/images/avatar.png',
  type = 'website',
  url = 'https://tyvick.com',
  keywords = [
    'Staff Product Manager',
    'Product Manager',
    'Discord',
    'Twitch',
    'Amazon',
    'Fire TV',
    'Product Management',
    'Tech PM',
    'Growth Product Manager',
    'Tyler Vickers',
  ],
  structuredData,
}) => {
  useEffect(() => {
    const fullUrl = url;
    const fullImageUrl = image.startsWith('http') ? image : `https://tyvick.com${image}`;

    // Update document title
    document.title = title;

    // Helper function to update or create meta tags
    const setMetaTag = (attr: string, key: string, content: string) => {
      let element = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attr, key);
        document.head.appendChild(element);
      }
      element.content = content;
    };

    // Primary Meta Tags
    setMetaTag('name', 'title', title);
    setMetaTag('name', 'description', description);
    if (keywords.length > 0) {
      setMetaTag('name', 'keywords', keywords.join(', '));
    }
    setMetaTag('name', 'author', PERSONAL_INFO.name);

    // Open Graph / Facebook
    setMetaTag('property', 'og:type', type);
    setMetaTag('property', 'og:url', fullUrl);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', fullImageUrl);
    setMetaTag('property', 'og:site_name', `${PERSONAL_INFO.name} Portfolio`);

    // Twitter Card
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:url', fullUrl);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', fullImageUrl);

    // Canonical link
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = fullUrl;

    // Structured Data — use @graph when page provides schemas, else fall back to Person + WebSite
    const schemas: SchemaObject[] = structuredData ?? [
      getPersonSchema(fullUrl),
      getWebSiteSchema(),
    ];

    const graphPayload = {
      '@context': 'https://schema.org',
      '@graph': schemas,
    };

    // Add or update JSON-LD script
    let jsonLdScript = document.querySelector('script[type="application/ld+json"]');
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script');
      jsonLdScript.type = 'application/ld+json';
      document.head.appendChild(jsonLdScript);
    }
    jsonLdScript.textContent = JSON.stringify(graphPayload);
  }, [title, description, image, type, url, keywords, structuredData]);

  return null;
};

export default SEO;
