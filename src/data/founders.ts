/**
 * Founder profiles. These are TEMPORARY placeholders.
 * The founders will supply real names, roles, biographies, photos and links.
 *
 * To replace a photo: put the file in /public/images/founders/ and set `photo`
 * to its path, for example '/images/founders/founder-one.jpg'.
 * Leave `photo` empty to show the monogram placeholder.
 */

export type Founder = {
  id: string;
  name: string;
  role: string;
  bio: string;
  /** Path to a real photo, for example '/images/founders/name.jpg'. Empty = placeholder. */
  photo: string;
  /** Two-letter monogram shown while no photo is set. */
  monogram: string;
  /** Accent color for the placeholder card (CSS color). */
  accent: string;
  /** Optional links. Add only real URLs. */
  links: { label: string; url: string }[];
  /** True while the profile uses placeholder text. Set to false when real data is added. */
  placeholder: boolean;
};

export const founders: Founder[] = [
  {
    id: 'founder-one',
    name: 'Founder One',
    role: 'Co-founder',
    bio: 'Founder biography will be added here. This profile is a placeholder reserved for one of the two founders of AMETHYST.',
    photo: '',
    monogram: 'F1',
    accent: '#7c3aed',
    links: [],
    placeholder: true,
  },
  {
    id: 'founder-two',
    name: 'Founder Two',
    role: 'Co-founder',
    bio: 'Founder biography will be added here. This profile is a placeholder reserved for one of the two founders of AMETHYST.',
    photo: '',
    monogram: 'F2',
    accent: '#22d3ee',
    links: [],
    placeholder: true,
  },
];
