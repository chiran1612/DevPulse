import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/devpulse-dashboard';

export const Route = createFileRoute('/history')({
  head: () => ({ meta: [
    { title: 'Recently Viewed — DevPulse' },
    { name: 'description', content: 'Recently Viewed for your developer technology stack in DevPulse.' },
    { property: 'og:title', content: 'Recently Viewed — DevPulse' },
    { property: 'og:description', content: 'Recently Viewed for your developer technology stack in DevPulse.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: () => <Dashboard view="Recently Viewed" />,
});
