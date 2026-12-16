import { projects, experience, skills } from './content.js';

export const keywords = {
  voxal: ['voxel', 'vocal', 'vox all', 'voxal', 'pantry', 'grocery', 'groceries', 'shopping list', 'receipts', 'meal planning', 'spending', 'expense tracker', 'expense tracking', 'tracking expenses', 'expenses', 'meal planner', 'budgeting', 'shopping', 'pantry management', 'receipt scanner'],
  lotus: ['lotus', 'healthcare', 'health care', 'symptoms', 'medical costs', 'health', 'health benefits', 'insurance', 'patient', 'disease'],
  redline: ['red line', 'redline', 'computer vision', 'vehicle damage', 'car damage', 'repair costs', 'car repair', 'yolo'],
  pulse: ['pulse', 'stocks', 'stock market', 'market data', 'market pipeline', 'stock prices', 'airflow', 'stock', 'stocks dashboard'],
  suits: ['shadows and suits', 'shadow and suits', 'shadows', 'suits', 'holdem', 'poker', 'medieval', 'hold em', 'card game', 'game', 'poker game'],
  voice: ['voice agent stress tester', 'voice agent tester', 'voice agent project', 'stress tester', 'stress test', 'voice testing', 'load testing', 'stress testing', 'voice stress', 'voice tester', 'voice pipeline', 'speech pipeline', 'audio testing'],
  risk: ['risk dashboard analyzer', 'risk dashboard', 'risk', 'portfolio risk', 'financial risk', 'risk analyzer', 'risk analysis'],
};

export const sections = {
  experience: ['experience', 'work experience', 'career', 'internship', 'internships', 'jobs', 'employment', 'work history', 'where did he work', 'where has he worked', 'where have you worked', 'where did you work', 'where did pradyun work', 'where he worked', 'employers', 'deep gram', 'united nations', 'robotics', 'peddie hacks', 'peddie', 'un desa', 'deepgram', 'alla core', ...experience.flatMap(job => [job.org, job.title])],
  skills: ['skills', 'tech stack', 'technologies', 'language', 'languages', 'coding skills', 'frameworks', 'tools', 'data and cloud', ...skills.flatMap(group => [group.label, ...group.items.filter(item => item.length > 1)])],
  about: ['about', 'bio', 'about me', 'about him', 'about yourself', 'who is pradyun', 'who are you', 'background', 'did he study', 'did i study', 'do you study', 'does he study', 'did pradyun study', 'studies', 'studying', 'degree', 'major', 'education', 'college', 'school', 'madison', 'university'],
  contact: ['contact', 'email', 'e mail', 'linkedin', 'linked in', 'github', 'git hub', 'socials', 'social links', 'get in touch', 'reach him', 'reach you'],
  projects: ['projects', 'work', 'project list', 'portfolio', 'gallery', 'all projects', 'portfolio projects', 'voice projects'],
  top: ['home', 'top', 'start', 'beginning', 'landing page', 'player', 'project shuffle'],
};

function normalize(text) {
  return text.toLowerCase().replaceAll('&', ' and ').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

const destinations = Object.entries({ ...keywords, ...sections }).map(([id, terms]) =>
  [id, terms.map(normalize)]);
const includes = (text, term) => (' ' + text + ' ').includes(' ' + term + ' ');

function namedProjects(query) {
  return projects.filter(project => includes(query, normalize(project.title)));
}

export function matchTopic(text) {
  const query = normalize(text);
  const names = namedProjects(query);
  if (names.length) return names.length === 1 ? names[0].id : 'projects';
  if (/\b(voice ai|voice projects|voice assistant projects)\b/.test(query)) return 'projects';
  if (/\babout pradyun$/.test(query)) return 'about';
  // Explicit section requests outrank broad project keywords like “computer vision”.
  if (/\b(experience|internships?)\b/.test(query)) return 'experience';
  if (/\b(skills|languages|tech stack)\b/.test(query) && !/\b(app|project)\b/.test(query)) return 'skills';
  const matches = destinations.filter(([, terms]) => terms.some(term => includes(query, term)
    && (term !== 'about' || /(?:^| )about(?: section| page)?$/.test(query))
    && (term !== 'work' || !/\bdoes (?:it|this|that) work\b/.test(query))));
  const specific = matches.filter(([id]) => keywords[id]);
  if (specific.length > 1) return 'projects';
  return matches[0]?.[0];
}

const negated = /\b(dont|do not|never|not|didnt|shouldnt|without opening|stay here)\b/;
const comparison = /\b(compare|comparison|versus|vs|difference|between)\b/;
const navigate = /\b(show|open|take me|go to|go back to|bring me|bring up|pull up|navigate|scroll|jump|head to|switch to|let me see|can i see|can i view|display|find)\b/;
// Export this same anchored pattern to the voice server. Only a whole final
// utterance can hang up. Keep observed STT errors separate from real commands.
const leadIn = '(?:(?:ok|okay|alright|hey) )?(?:(?:can you|could you|would you|lets) )?(?:please )?';
const commands = [
  'end (?:the |this |our |my )?(?:call|session|conversation|chat)',
  'hang ?up', 'disconnect', 'stop listening',
  'turn (?:off (?:the )?mic(?:rophone)?|(?:the )?mic(?:rophone)? off)',
];
export const endCall = new RegExp(`^(?:endicol|${leadIn}(?:${commands.join('|')})(?: please| now)?)$`);

export function voiceCommand(text, previous) {
  const query = normalize(text);
  if (endCall.test(query)) return 'end';
  if (negated.test(query)) return;
  if (/^(?:please |can you )?(?:close|dismiss|exit)(?: (?:the |this )?(?:it|that|this|project|window|dialog|details))?(?: please)?$/.test(query)
    || /^(?:go |take me )?back$/.test(query)) return 'close';
  if (!navigate.test(query) && !/^(?:next|previous) (?:one|project)$/.test(query)) return;
  const step = query.match(/\b(next|previous) (?:one|project)\b/);
  if (step) {
    const index = projects.findIndex(project => project.id === previous);
    if (index < 0) return projects[step[1] === 'next' ? 0 : projects.length - 1].id;
    return projects[(index + (step[1] === 'next' ? 1 : -1) + projects.length) % projects.length].id;
  }
  if (/\b(the project|the one|what) (?:you |we )?(?:just )?(?:mentioned|talked about|discussed)\b/.test(query)) return previous;
  const topic = matchTopic(query);
  if (topic) return topic;
  if (/^(?:show me|open|go to) (?:the )?project$/.test(query)) return previous ?? 'projects';
  if (/\b(it|that|this|there|the app|that one)(?: place| one| project| app)?(?: please| now)?$/.test(query) || query === 'show me') return previous;
}

// The visitor can describe a project without saying its title. In that case
// the spoken answer may identify it. Only one view change is allowed per turn.
export function createVoiceRouter(topic, onNavigate, onEnd) {
  let followReply = false;
  let reply = '';

  function go(destination, source) {
    followReply = false;
    if (import.meta.env?.DEV) console.debug('[guide] navigation', source, destination);
    if (destination === 'end') return onEnd();
    if (destination !== 'close') topic.current = destination;
    onNavigate(destination);
  }

  function hear(text) {
    reply = '';
    followReply = false;
    const query = normalize(text);
    const command = voiceCommand(text, topic.current);
    if (command) return go(command, 'command');

    if (negated.test(query) || comparison.test(query) || namedProjects(query).length > 1) return;

    // Resolve the visitor's own topic first. An example in the answer must
    // never replace a section or a specific project they already identified.
    const subject = matchTopic(text);
    if (subject) return go(subject, 'question');
    // Only infer a missing project name for requests about an app or build.
    followReply = !/\b(list all|which projects)\b/.test(query) && /\b(app|project|built|build|created|made|the one|the tool)\b/.test(query);
  }

  function respond(text) {
    if (!followReply) return;
    reply += ' ' + text;
    const query = normalize(reply);
    const names = namedProjects(query);
    if (names.length > 1 || comparison.test(query) || /\b(cant|cannot|couldnt|unable to|only talk about)\b/.test(query)) {
      followReply = false;
      return;
    }
    if (names.length === 1) go(names[0].id, 'spoken answer');
  }

  return { hear, respond };
}
