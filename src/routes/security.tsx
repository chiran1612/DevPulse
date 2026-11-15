import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/devpulse-dashboard';

export const Route = createFileRoute('/security')({
  head: () => ({ meta: [
    { title: 'Security — DevPulse' },
    { name: 'description', content: 'Security for your developer technology stack in DevPulse.' },
    { property: 'og:title', content: 'Security — DevPulse' },
    { property: 'og:description', content: 'Security for your developer technology stack in DevPulse.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <Dashboard view="Security" />,
});
