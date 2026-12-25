/**
 * Product catalogue.
 *
 * To add a future product:
 * 1. Add an entry here with a unique `slug` and `status: 'upcoming' | 'available'`.
 * 2. Optionally create a page file in src/pages/products/<slug>.astro that renders
 *    the shared product template with this data.
 *
 * Do not invent products that the studio has not announced.
 */

export type ProductFeature = {
  id: string;
  title: string;
  summary: string;
  details: string;
  icon: 'wifi' | 'devices' | 'message' | 'folder';
};

export type ProductScreenshot = {
  id: string;
  title: string;
  caption: string;
  /** Path to a real screenshot in /public/images/ecos/. Empty = placeholder card. */
  src: string;
};

export type Product = {
  slug: string;
  name: string;
  family: string;
  status: 'upcoming' | 'available';
  statusLabel: string;
  headline: string;
  summary: string;
  description: string[];
  accent: string;
  accentSecondary: string;
  platforms: string[];
  features: ProductFeature[];
  screenshots: ProductScreenshot[];
  /** True when the feature copy is the planned scope and not yet verified against a build. */
  featuresArePlanned: boolean;
};

export const products: Product[] = [
  {
    slug: 'amethyst-ecos',
    name: 'Amethyst Ecos',
    family: 'Amethyst',
    status: 'upcoming',
    statusLabel: 'In development',
    headline: 'Your devices, connected on your terms.',
    summary:
      'Amethyst Ecos is the first product from AMETHYST: a local-first experience for messaging and file sharing across your own devices.',
    description: [
      'Amethyst Ecos connects the devices you already use. It is designed around a local-first idea: your messages and files stay on your devices and move directly between them on your local network.',
      'This page describes the product scope the studio is building. Features listed below are the planned scope and have not been verified against a public release yet. Verified details, screenshots and recordings will replace these placeholders when the founders supply them.',
    ],
    accent: '#7c3aed',
    accentSecondary: '#22d3ee',
    platforms: ['Android', 'Windows', 'Linux'],
    featuresArePlanned: true,
    features: [
      {
        id: 'connectivity',
        title: 'Device connectivity',
        summary: 'Connect your devices on the same local network.',
        details:
          'Amethyst Ecos is designed to find and connect your own devices on a local network. Pairing instructions will be published in the documentation after verification.',
        icon: 'wifi',
      },
      {
        id: 'local-first',
        title: 'Local-first, multi-device',
        summary: 'One experience across Android, Windows and Linux.',
        details:
          'The experience is built around local-first storage and direct device-to-device sync. Your data is designed to live on your devices first, across every supported platform.',
        icon: 'devices',
      },
      {
        id: 'messaging',
        title: 'Messaging',
        summary: 'Send messages between your connected devices.',
        details:
          'Messaging is part of the planned scope. Exact capabilities, limits and supported message types will be documented once verified.',
        icon: 'message',
      },
      {
        id: 'file-sharing',
        title: 'File sharing',
        summary: 'Move files between your devices.',
        details:
          'File sharing is part of the planned scope. Supported file sizes, types and transfer behaviour will be documented once verified.',
        icon: 'folder',
      },
    ],
    screenshots: [
      {
        id: 'ecos-01',
        title: 'Application screenshot — messaging',
        caption: 'Replace with a real capture of the Amethyst Ecos messaging screen.',
        src: '',
      },
      {
        id: 'ecos-02',
        title: 'Application screenshot — file sharing',
        caption: 'Replace with a real capture of the Amethyst Ecos file sharing screen.',
        src: '',
      },
      {
        id: 'ecos-03',
        title: 'Application screenshot — device list',
        caption: 'Replace with a real capture of the Amethyst Ecos device screen.',
        src: '',
      },
    ],
  },
];

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getEcos(): Product {
  return products[0];
}
