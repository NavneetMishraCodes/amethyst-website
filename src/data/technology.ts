/**
 * Technology & Innovation editorial content.
 *
 * Add entries to publish ideas, notes and experiments. Only write about work
 * that actually exists. Do not add benchmarks, research claims or achievements
 * that have not been measured or confirmed.
 */

export type TechEntry = {
  id: string;
  title: string;
  kicker: string;
  summary: string;
  paragraphs: string[];
  /** Status of the work, for example 'Exploration' or 'In development'. */
  status: string;
  /** Optional link to related work inside this site. */
  link?: { label: string; href: string };
};

export const techPillars = [
  {
    title: 'Local-first software',
    text: 'We are interested in software that keeps your data on your own devices. Your tools should work for you, with or without a remote server.',
    accent: 'violet',
  },
  {
    title: 'Human interfaces',
    text: 'We care about how software feels. Clear layouts, honest states and motion that explains instead of disturbs.',
    accent: 'cyan',
  },
  {
    title: 'Craft across platforms',
    text: 'We build for Android, Windows and Linux. One product should feel at home on every screen you own.',
    accent: 'amber',
  },
  {
    title: 'Performance as respect',
    text: 'Fast software respects your time and your device. We treat performance as a design requirement, not an extra.',
    accent: 'violet',
  },
];

export const techEntries: TechEntry[] = [
  {
    id: 'local-first',
    title: 'Why we start with local-first',
    kicker: 'Approach',
    summary: 'Amethyst Ecos begins from a simple question: what if your devices could talk to each other without a middleman?',
    paragraphs: [
      'Most messaging and file sharing tools route your data through a remote server. That works, but it puts a third party between you and your own devices.',
      'Amethyst Ecos explores a local-first model. Devices on the same network connect directly, so your messages and files stay close to you. This is the design direction behind our first product.',
      'We will publish what we learn as the product matures. Nothing on this page is a benchmark or a claim of a finished system; it is the direction of our work.',
    ],
    status: 'Direction',
    link: { label: 'Explore Amethyst Ecos', href: '/products/amethyst-ecos' },
  },
  {
    id: 'motion-with-purpose',
    title: 'Motion with purpose',
    kicker: 'Interface',
    summary: 'This website is also a small experiment: how much motion helps understanding before it becomes noise?',
    paragraphs: [
      'We use scroll-triggered reveals, a small interactive 3D gem and mouse-responsive light. Each effect has a job: guide attention, show structure or add character.',
      'Heavy effects load only when they are visible. Reduced-motion settings turn them off. The page still works with no animation at all.',
    ],
    status: 'Experiment',
  },
  {
    id: 'open-explorations',
    title: 'Open explorations',
    kicker: 'Studio notes',
    summary: 'A space for future notes on tools, prototypes and ideas from the studio.',
    paragraphs: [
      'This section is built to grow. New entries can be added to src/data/technology.ts without changing any layout code.',
      'No entry is listed here until there is real work to describe.',
    ],
    status: 'Reserved',
  },
];
