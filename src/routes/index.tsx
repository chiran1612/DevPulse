import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from '@/components/devpulse-dashboard';

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: 'For You — DevPulse' },
    { name: 'description', content: 'A focused developer intelligence feed for your technology stack.' },
    { property: 'og:title', content: 'For You — DevPulse' },
    { property: 'og:description', content: 'A focused developer intelligence feed for your technology stack.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
function Index() {
  return <Dashboard />;
}
