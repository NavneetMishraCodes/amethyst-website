/**
 * Documentation structure for Amethyst Ecos.
 *
 * Each entry becomes a page at /docs/<slug>. Content is an array of blocks.
 * A block marked `placeholder: true` shows an honest "not verified yet" note.
 * Replace placeholder blocks with verified instructions when available.
 */

export type DocBlock =
  | { type: 'paragraph'; text: string; placeholder?: boolean }
  | { type: 'steps'; title?: string; items: string[]; placeholder?: boolean }
  | { type: 'list'; title?: string; items: string[]; placeholder?: boolean }
  | { type: 'faq'; items: { q: string; a: string; placeholder?: boolean }[] }
  | { type: 'note'; text: string };

export type DocPage = {
  slug: string;
  title: string;
  summary: string;
  icon: 'rocket' | 'download' | 'plug' | 'network' | 'message' | 'folder' | 'help' | 'wrench';
  order: number;
  blocks: DocBlock[];
};

export const docs: DocPage[] = [
  {
    slug: 'getting-started',
    title: 'Getting started',
    summary: 'What Amethyst Ecos is and how to prepare for it.',
    icon: 'rocket',
    order: 1,
    blocks: [
      {
        type: 'paragraph',
        text: 'Amethyst Ecos is the first product from AMETHYST. It is designed to connect your own devices for messaging and file sharing on a local network.',
      },
      {
        type: 'paragraph',
        text: 'Amethyst Ecos has not been released yet. The guides in this section describe the planned setup flow. Steps will be verified and updated once a public release is available.',
        placeholder: true,
      },
      {
        type: 'list',
        title: 'What you will need',
        items: [
          'A supported device: Android, Windows or Linux.',
          'All devices on the same local network.',
          'A release of Amethyst Ecos for each platform. See the Downloads page.',
        ],
        placeholder: true,
      },
    ],
  },
  {
    slug: 'installation',
    title: 'Installation',
    summary: 'Install Amethyst Ecos on Android, Windows and Linux.',
    icon: 'download',
    order: 2,
    blocks: [
      {
        type: 'note',
        text: 'Installation instructions are being verified. Download links will only appear on the Downloads page when an official release exists.',
      },
      {
        type: 'steps',
        title: 'Android',
        items: [
          '[Placeholder] Download the official Android package from the Downloads page.',
          '[Placeholder] Open the downloaded file and follow the on-screen prompt.',
          '[Placeholder] Instructions for store installations will be added when available.',
        ],
        placeholder: true,
      },
      {
        type: 'steps',
        title: 'Windows',
        items: [
          '[Placeholder] Download the official Windows installer from the Downloads page.',
          '[Placeholder] Verify the SHA-256 checksum shown on the Downloads page.',
          '[Placeholder] Run the installer and follow the on-screen prompt.',
        ],
        placeholder: true,
      },
      {
        type: 'steps',
        title: 'Linux',
        items: [
          '[Placeholder] Download the official Linux package for your architecture.',
          '[Placeholder] Verify the SHA-256 checksum shown on the Downloads page.',
          '[Placeholder] Package format and install command will be documented when verified.',
        ],
        placeholder: true,
      },
    ],
  },
  {
    slug: 'device-setup',
    title: 'Device setup',
    summary: 'Connect your devices to Amethyst Ecos.',
    icon: 'plug',
    order: 3,
    blocks: [
      {
        type: 'paragraph',
        text: 'Amethyst Ecos is designed to work across your Android, Windows and Linux devices. Pairing instructions will be published here after they are verified.',
        placeholder: true,
      },
      {
        type: 'steps',
        title: 'Planned pairing flow',
        items: [
          '[Placeholder] Install Amethyst Ecos on each device.',
          '[Placeholder] Make sure all devices are on the same local network.',
          '[Placeholder] Open the device screen and follow the pairing prompt.',
        ],
        placeholder: true,
      },
    ],
  },
  {
    slug: 'local-network',
    title: 'Local network requirements',
    summary: 'What your network needs for devices to find each other.',
    icon: 'network',
    order: 4,
    blocks: [
      {
        type: 'paragraph',
        text: 'Amethyst Ecos is local-first. Devices are designed to find each other on the same local network, so the network setup matters.',
        placeholder: true,
      },
      {
        type: 'list',
        title: 'Planned requirements',
        items: [
          '[Placeholder] All devices connected to the same router or local network.',
          '[Placeholder] Client isolation disabled on the network, so devices can reach each other.',
          '[Placeholder] Firewall rules that allow the app on private networks. Specific ports will be listed when verified.',
          '[Placeholder] VPN settings that do not block local device discovery.',
        ],
        placeholder: true,
      },
    ],
  },
  {
    slug: 'messaging',
    title: 'Messaging',
    summary: 'Send messages between your connected devices.',
    icon: 'message',
    order: 5,
    blocks: [
      {
        type: 'paragraph',
        text: 'Messaging is part of the planned Amethyst Ecos scope. A verified guide will be added after the feature is available in a public release.',
        placeholder: true,
      },
    ],
  },
  {
    slug: 'file-sharing',
    title: 'File sharing',
    summary: 'Share files between your connected devices.',
    icon: 'folder',
    order: 6,
    blocks: [
      {
        type: 'paragraph',
        text: 'File sharing is part of the planned Amethyst Ecos scope. A verified guide will be added after the feature is available in a public release.',
        placeholder: true,
      },
    ],
  },
  {
    slug: 'faqs',
    title: 'FAQs',
    summary: 'Common questions about Amethyst and Amethyst Ecos.',
    icon: 'help',
    order: 7,
    blocks: [
      {
        type: 'faq',
        items: [
          {
            q: 'What is AMETHYST?',
            a: 'AMETHYST is a technology and innovation studio. We design software, digital products and technology-led experiences.',
          },
          {
            q: 'What is Amethyst Ecos?',
            a: 'Amethyst Ecos is the first product from AMETHYST. It is designed as a local-first, multi-device experience for messaging and file sharing.',
          },
          {
            q: 'Is Amethyst Ecos available to download?',
            a: 'Not yet. The Downloads page will list official files and release details once a release is ready.',
          },
          {
            q: 'Which platforms will Amethyst Ecos support?',
            a: 'The expected platforms are Android, Windows and Linux.',
          },
          {
            q: 'When will Amethyst Ecos be released?',
            a: 'A release date has not been announced. Follow the Downloads page for updates.',
            placeholder: true,
          },
        ],
      },
    ],
  },
  {
    slug: 'troubleshooting',
    title: 'Troubleshooting',
    summary: 'Help when something does not work as expected.',
    icon: 'wrench',
    order: 8,
    blocks: [
      {
        type: 'paragraph',
        text: 'Troubleshooting guides will be added after the first public release. Steps below are placeholders and are not yet verified.',
        placeholder: true,
      },
      {
        type: 'list',
        title: 'Planned checks',
        items: [
          '[Placeholder] Make sure all devices are on the same local network.',
          '[Placeholder] Check that the firewall allows the app on private networks.',
          '[Placeholder] Restart the app on each device and try again.',
        ],
        placeholder: true,
      },
    ],
  },
];

export function getDoc(slug: string): DocPage | undefined {
  return docs.find((d) => d.slug === slug);
}

export function sortedDocs(): DocPage[] {
  return [...docs].sort((a, b) => a.order - b.order);
}
