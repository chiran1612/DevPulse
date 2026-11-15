import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/devpulse-dashboard';

export const Route = createFileRoute('/settings')({
  head: () => ({ meta: [
    { title: 'Settings — DevPulse' },
    { name: 'description', content: 'Settings for your developer technology stack in DevPulse.' },
    { property: 'og:title', content: 'Settings — DevPulse' },
    { property: 'og:description', content: 'Settings for your developer technology stack in DevPulse.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <Dashboard view="Settings" />,
});
