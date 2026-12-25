/**
 * Global site data. Edit this file to change brand text, navigation and links.
 *
 * HONESTY RULE: leave a link as an empty string until an official URL exists.
 * The UI hides or disables entries with empty values. Do not add fake links.
 */

export const site = {
  name: 'AMETHYST',
  tagline: 'Cause with us you live the future.',
  description:
    'AMETHYST is a technology and innovation studio. We design software, digital products and technology-led experiences. Amethyst Ecos is our first product.',
  /** Short line used in the footer and meta titles. */
  shortDescription: 'Technology and innovation studio.',
  /**
   * Official social and repository links. Add a URL only when it is real.
   * Example: { label: 'GitHub', url: 'https://github.com/<org>', icon: 'github' }
   */
  socials: [] as { label: string; url: string; icon: 'github' | 'x' | 'linkedin' | 'instagram' }[],
  /** Official repository for Amethyst Ecos releases. Empty until supplied. */
  releasesRepoUrl: '',
};

export const nav = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Products', href: '/products' },
  { label: 'Technology', href: '/technology' },
  { label: 'Downloads', href: '/downloads' },
  { label: 'Docs', href: '/docs' },
  { label: 'Contact', href: '/contact' },
] as const;

export const footerColumns = [
  {
    title: 'Studio',
    links: [
      { label: 'Home', href: '/' },
      { label: 'About', href: '/about' },
      { label: 'Technology & Innovation', href: '/technology' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Products',
    links: [
      { label: 'All products', href: '/products' },
      { label: 'Amethyst Ecos', href: '/products/amethyst-ecos' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Downloads', href: '/downloads' },
      { label: 'Documentation', href: '/docs' },
      { label: 'FAQs', href: '/docs/faqs' },
      { label: 'Troubleshooting', href: '/docs/troubleshooting' },
    ],
  },
];
