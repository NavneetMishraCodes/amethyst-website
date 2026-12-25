/**
 * Contact page configuration.
 *
 * No contact backend is connected. The form on /contact composes a message
 * and shows a clear "not sent" state. It never pretends to send.
 *
 * When a real address is supplied, set PUBLIC_CONTACT_EMAIL in .env and it
 * will be shown, with a mailto link, on the contact page.
 */

export const contactTopics = [
  {
    id: 'general',
    label: 'General inquiries',
    description: 'Questions about AMETHYST, our work or this website.',
  },
  {
    id: 'business',
    label: 'Business inquiries',
    description: 'Commercial questions about our studio or products.',
  },
  {
    id: 'collaboration',
    label: 'Collaboration',
    description: 'Ideas for working together on a project or product.',
  },
  {
    id: 'support',
    label: 'Support',
    description: 'Help with Amethyst Ecos. See the documentation first for common answers.',
  },
] as const;

export type ContactTopicId = (typeof contactTopics)[number]['id'];

/** Official inbox addresses. Leave empty until supplied. */
export const contactEmails: Partial<Record<ContactTopicId, string>> = {};

/** Shown on the contact page. Edit once official accounts exist. */
export const contactNote = 'Official contact addresses are not published yet.';
