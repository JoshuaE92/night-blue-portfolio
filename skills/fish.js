// The fish. uses = every project or job where I used the skill; more uses = bigger fish.
window.FISH = [
  { name: 'python',      type: 'language',  uses: ['TroyGPT', 'This portfolio', 'BNY', 'UCF research'] },
  { name: 'react',       type: 'framework', uses: ['Pay Pals', 'Slay the Choir', 'ASA @ UCF'] },
  { name: 'typescript',  type: 'language',  uses: ['Pay Pals', 'Slay the Choir', 'ASA @ UCF'] },
  { name: 'swift',       type: 'language',  uses: ['Scan to Plan', 'METIL @ UCF'] },
  { name: 'fastapi',     type: 'framework', uses: ['Pay Pals', 'TroyGPT'] },
  { name: 'next.js',     type: 'framework', uses: ['Slay the Choir', 'ASA @ UCF'] },
  { name: 'postgresql',  type: 'tool',      uses: ['TroyGPT', 'BNY'] },
  { name: 'mongodb',     type: 'tool',      uses: ['Pay Pals', 'Slay the Choir'] },
  { name: 'three.js',    type: 'framework', uses: ['Pay Pals'] },
  { name: 'sqlalchemy',  type: 'tool',      uses: ['TroyGPT'] },
  // photo = which fish picture to borrow (dress.js recolors it)
  { name: 'gemini',      type: 'tool',      uses: ['Slay the Choir', 'BNY'], photo: 'postgresql' },
  { name: 'swiftui',     type: 'framework', uses: ['Scan to Plan', 'METIL @ UCF'], photo: 'react' },
  { name: 'arkit',       type: 'framework', uses: ['Scan to Plan', 'METIL @ UCF'], photo: 'fastapi' },
  { name: 'realitykit',  type: 'framework', uses: ['Scan to Plan', 'METIL @ UCF'], photo: 'next-js' },
  { name: 'javascript',  type: 'language',  uses: ['This portfolio'], photo: 'typescript' },
  { name: 'html',        type: 'language',  uses: ['This portfolio'], photo: 'swift' },
  { name: 'css',         type: 'language',  uses: ['This portfolio'], photo: 'typescript' },
];

// The little ones: smaller skills, as sea creatures instead of fish. No project list on these.
// spot = where it lives, as fractions of the tank (walkers only use x, a minus y counts up from the bottom). under = hides under the rock until you lift it.
window.CRITTERS = [
  { name: 'c',            kind: 'seahorse', spot: [.085, .33] },
  { name: 'prometheus',   kind: 'seahorse', spot: [.36, .57] },
  { name: 'tailwind',     kind: 'seahorse', spot: [.90, .44] },
  { name: 'java',         kind: 'starfish', spot: [.955, .70], turn: .3 },
  { name: 'firebase',     kind: 'starfish', spot: [.045, .52], turn: -.4 },
  { name: 'figma',        kind: 'starfish', spot: [.72, -207], phone: [.785, -169], turn: .9 },
  { name: 'flask',        kind: 'shrimp',   spot: [.46] },
  { name: 'node.js',      kind: 'shrimp',   spot: [.75] },
  { name: 'azure',        kind: 'crab',     spot: [.61] },
  { name: 'scikit-learn', kind: 'crab',     spot: [.89] },
  { name: 'docker',       kind: 'hermit',   spot: [.53] },
  { name: 'git',          kind: 'octopus',  under: [.12, -135] },
  { name: 'rag',          kind: 'crab',     under: [.075, 10] },
  { name: 'express',      kind: 'shrimp',   under: [.20, 6] },
];
