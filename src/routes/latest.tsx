import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/devpulse-dashboard';

export const Route = createFileRoute('/latest')({
  head: () => ({ meta: [
    { title: 'Latest — DevPulse' },
    { name: 'description', content: 'Latest for your developer technology stack in DevPulse.' },
    { property: 'og:title', content: 'Latest — DevPulse' },
    { property: 'og:description', content: 'Latest for your developer technology stack in DevPulse.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <Dashboard view="Latest" />,
});
