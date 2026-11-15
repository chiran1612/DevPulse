import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/devpulse-dashboard';

export const Route = createFileRoute('/saved')({
  head: () => ({ meta: [
    { title: 'Saved — DevPulse' },
    { name: 'description', content: 'Saved for your developer technology stack in DevPulse.' },
    { property: 'og:title', content: 'Saved — DevPulse' },
    { property: 'og:description', content: 'Saved for your developer technology stack in DevPulse.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <Dashboard view="Saved" />,
});
