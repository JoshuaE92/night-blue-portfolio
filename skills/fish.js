// The fish. uses = every project or job where I used the skill; more uses = bigger fish.
window.FISH = [
  { name: 'python',      type: 'language',  uses: ['Pay Pals', 'TroyGPT', 'This portfolio', 'BNY', 'UCF research'] },
  { name: 'react',       type: 'framework', uses: ['Pay Pals', 'Slay the Choir', 'ASA @ UCF'] },
  { name: 'typescript',  type: 'language',  uses: ['Pay Pals', 'Slay the Choir', 'ASA @ UCF'] },
  { name: 'swift',       type: 'language',  uses: ['Scan to Plan', 'IST @ UCF'] },
  { name: 'fastapi',     type: 'framework', uses: ['Pay Pals', 'TroyGPT'] },
  { name: 'next.js',     type: 'framework', uses: ['Slay the Choir', 'ASA @ UCF'] },
  { name: 'postgresql',  type: 'tool',      uses: ['TroyGPT', 'BNY'] },
  { name: 'mongodb',     type: 'tool',      uses: ['Pay Pals', 'Slay the Choir'] },
  { name: 'three.js',    type: 'framework', uses: ['Pay Pals'] },
  { name: 'sqlalchemy',  type: 'tool',      uses: ['TroyGPT'] },
  // photo = which fish picture to borrow (dress.js recolors it)
  { name: 'swiftui',     type: 'framework', uses: ['Scan to Plan', 'IST @ UCF'], photo: 'react' },
  { name: 'arkit',       type: 'framework', uses: ['Scan to Plan', 'IST @ UCF'], photo: 'fastapi' },
  { name: 'realitykit',  type: 'framework', uses: ['Scan to Plan', 'IST @ UCF'], photo: 'next-js' },
  { name: 'javascript',  type: 'language',  uses: ['This portfolio'], photo: 'typescript' },
  { name: 'html',        type: 'language',  uses: ['This portfolio'], photo: 'swift' },
  { name: 'css',         type: 'language',  uses: ['This portfolio'], photo: 'typescript' },
];

// The little ones: smaller skills, as sea creatures instead of fish. No project list on these.
// spot = where it lives, as fractions of the tank (walkers only use x, a minus y counts up from the bottom). under = hides under the rock until you lift it.
window.CRITTERS = [
  { name: 'c',            kind: 'seahorse', spot: [.235, .30] },
  { name: 'prometheus',   kind: 'seahorse', spot: [.335, .36] },
  { name: 'tailwind',     kind: 'seahorse', spot: [.79, .46] },
  { name: 'java',         kind: 'starfish', spot: [.625, .30], turn: .3 },
  { name: 'firebase',     kind: 'starfish', spot: [.27, .40], turn: -.4 },
  { name: 'figma',        kind: 'starfish', spot: [.72, -207], phone: [.785, -169], turn: .9 },
  { name: 'flask',        kind: 'shrimp',   spot: [.37] },
  { name: 'node.js',      kind: 'shrimp',   spot: [.58] },
  { name: 'azure',        kind: 'crab',     spot: [.66] },
  { name: 'scikit-learn', kind: 'crab',     spot: [.62] },
  { name: 'docker',       kind: 'hermit',   spot: [.35] },
  { name: 'git',          kind: 'octopus',  under: [.12, -135] },
  { name: 'rag',          kind: 'crab',     under: [.075, 10] },
  { name: 'express',      kind: 'shrimp',   under: [.20, 6] },
];

// How each name is written on its plate. The names above stay lowercase because the code looks things up by them.
window.LABEL = {
  python: 'Python', react: 'React', typescript: 'TypeScript', swift: 'Swift', fastapi: 'FastAPI', 'next.js': 'Next.js', postgresql: 'PostgreSQL', mongodb: 'MongoDB',
  'three.js': 'Three.js', sqlalchemy: 'SQLAlchemy', swiftui: 'SwiftUI', arkit: 'ARKit', realitykit: 'RealityKit', javascript: 'JavaScript', html: 'HTML', css: 'CSS',
  c: 'C', prometheus: 'Prometheus', tailwind: 'Tailwind', java: 'Java', firebase: 'Firebase', figma: 'Figma', flask: 'Flask', 'node.js': 'Node.js', azure: 'Azure',
  'scikit-learn': 'scikit-learn', docker: 'Docker', git: 'Git', rag: 'RAG', express: 'Express',
};
