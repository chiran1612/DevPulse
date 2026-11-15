import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/devpulse-dashboard';

export const Route = createFileRoute('/tutorials')({
  head: () => ({ meta: [
    { title: 'Tutorials — DevPulse' },
    { name: 'description', content: 'Tutorials for your developer technology stack in DevPulse.' },
    { property: 'og:title', content: 'Tutorials — DevPulse' },
    { property: 'og:description', content: 'Tutorials for your developer technology stack in DevPulse.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <Dashboard view="Tutorials" />,
});
