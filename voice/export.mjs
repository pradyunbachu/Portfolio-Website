import { writeFileSync } from 'node:fs';
import { endCall, keywords, sections } from '../src/data/voiceNavigation.js';
import { about, experience, projects, skills } from '../src/data/content.js';

// Keep URLs, contact details and presentation assets out of spoken context.
const portfolio = {
  about: about.paragraph,
  experience: experience.map(({ title, org, date, location }) => ({ title, org, date, location })),
  projects: projects.map(({ id, title, category, date, wip, summary, description, tech }) => ({ keywords: keywords[id], title, category, date, wip, summary, description, tech })),
  skills,
  sections,
  endCallPattern: endCall.source,
};

writeFileSync(new URL('./portfolio.json', import.meta.url), JSON.stringify(portfolio));
