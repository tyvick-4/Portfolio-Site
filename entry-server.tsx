/* Build-time server entry. `npm run build` compiles this with `vite build --ssr`
   and scripts/prerender.mjs calls it to write real HTML for every case study
   and the Writing page, so crawlers and AI agents read the content without running JavaScript. */
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import CaseStudyPage from './pages/CaseStudyPage';
import WritingPage from './pages/WritingPage';

export { CASE_STUDIES, PERSONAL_INFO } from './constants';
export { ESSAYS } from './content/writing';
export {
  getCaseStudySchemas,
  caseStudyUrl,
  caseStudyPageTitle,
  getEssaySchemas,
  WRITING_DESCRIPTION,
  WRITING_URL,
} from './components/SEO';

/** Renders one prerendered route to HTML. The tree matches App's client tree
    (Layout > page) so the browser can hydrate it. */
export function render(url: string): string {
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route path="case-study/:slug" element={<CaseStudyPage />} />
            <Route path="writing" element={<WritingPage />} />
          </Route>
        </Routes>
      </StaticRouter>
    </React.StrictMode>
  );
}
