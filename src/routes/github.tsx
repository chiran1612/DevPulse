import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/devpulse-dashboard';

export const Route = createFileRoute('/github')({
  head: () => ({ meta: [
    { title: 'GitHub Projects — DevPulse' },
    { name: 'description', content: 'GitHub Projects for your developer technology stack in DevPulse.' },
    { property: 'og:title', content: 'GitHub Projects — DevPulse' },
    { property: 'og:description', content: 'GitHub Projects for your developer technology stack in DevPulse.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <Dashboard view="GitHub Projects" />,
});
