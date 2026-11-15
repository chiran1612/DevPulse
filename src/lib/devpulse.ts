// Browser-safe display contracts and pure sample helpers. No server-only libraries or secrets belong here.
export type ContentCategory = "Release" | "Security" | "GitHub Project" | "Tutorial" | "News";
export interface ContentItem {
  id: string;
  title: string;
  description: string;
  source: string;
  url: string;
  tags: string[];
  category: ContentCategory;
  important: boolean;
  demo: boolean;
  publishedAt?: string;
  why?: string;
  repository?: {
    full_name?: string;
    language?: string;
    stars?: number;
    forks?: number;
    updated_at?: string;
  };
  release?: { technology?: string; version?: string };
}
// Deliberately illustrative: no fabricated dates, versions, scores or repository metrics.
export const sampleContent: ContentItem[] = [
  {
    id: "spring-release",
    title: "Spring Boot release notes: what to review before upgrading",
    description:
      "Review dependency changes, migration guidance, and compatibility notes before your next Spring Boot upgrade.",
    source: "Spring Blog",
    url: "https://spring.io/blog",
    tags: ["Spring Boot", "Java"],
    category: "Release",
    important: true,
    demo: true,
  },
  {
    id: "java-security",
    title: "Java security updates: a closer look at your dependencies",
    description:
      "A sample security briefing for your Java stack. Check official advisories and affected versions before taking action.",
    source: "OpenJDK",
    url: "https://openjdk.org/",
    tags: ["Java", "Application Security"],
    category: "Security",
    important: true,
    demo: true,
  },
  {
    id: "pg-performance",
    title: "PostgreSQL query performance: beyond adding an index",
    description:
      "Explore query plans, index trade-offs, and the fundamentals of making database performance measurable.",
    source: "PostgreSQL",
    url: "https://www.postgresql.org/docs/current/performance-tips.html",
    tags: ["PostgreSQL", "Performance Engineering"],
    category: "Tutorial",
    important: false,
    demo: true,
  },
  {
    id: "spring-ai",
    title: "Explore Spring AI for your next Java application",
    description:
      "A project discovery example for developers connecting Spring applications to AI models and tools.",
    source: "GitHub",
    url: "https://github.com/spring-projects/spring-ai",
    tags: ["Spring Boot", "Java", "Generative AI"],
    category: "GitHub Project",
    important: false,
    demo: true,
  },
  {
    id: "docker-build",
    title: "Smaller Docker images, more predictable deployments",
    description:
      "Explore multi-stage builds and build cache strategies in the official Docker documentation.",
    source: "Docker Docs",
    url: "https://docs.docker.com/build/building/multi-stage/",
    tags: ["Docker"],
    category: "Tutorial",
    important: false,
    demo: true,
  },
  {
    id: "react-patterns",
    title: "React rendering patterns worth revisiting",
    description:
      "An example reading-list item covering component purity, state, and rendering in React.",
    source: "React",
    url: "https://react.dev/learn",
    tags: ["React", "TypeScript"],
    category: "Tutorial",
    important: false,
    demo: true,
  },
];
// Catalogue used by the preview/editor. The Java catalogue is seeded separately through Flyway metadata.
export const technologyCategories: Record<string, string[]> = {
  "Programming languages": [
    "Java",
    "JavaScript",
    "TypeScript",
    "Python",
    "Go",
    "Kotlin",
    "C#",
    "Rust",
  ],
  Backend: [
    "Spring Boot",
    "Spring Security",
    "Hibernate",
    "JPA",
    "Node.js",
    "Django",
    "FastAPI",
    "Microservices",
    "REST APIs",
    "GraphQL",
  ],
  Databases: ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch"],
  Frontend: ["React", "Angular", "Vue", "Next.js"],
  "DevOps & cloud": ["Docker", "Kubernetes", "AWS", "Azure", "Jenkins", "GitHub Actions"],
  AI: ["Generative AI", "LLMs", "RAG", "AI Agents", "MCP", "AI Coding Tools"],
  Architecture: [
    "System Design",
    "Distributed Systems",
    "Event-Driven Architecture",
    "Performance Engineering",
    "Application Security",
  ],
};
// Sample-only filtering: AND between filters and between search words; a word can match any text field.
// Live filtering and scoring happen in ContentService/RelevanceService, not this helper.
export function filterContent(
  items: ContentItem[],
  options: {
    topics: string[];
    strict: boolean;
    search: string;
    category?: string;
    saved?: string[] | undefined;
  },
) {
  const words = options.search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return items.filter(
    (item) =>
      (!options.strict || item.tags.some((tag) => options.topics.includes(tag))) &&
      (!options.category || options.category === "All" || item.category === options.category) &&
      (!options.saved || options.saved.includes(item.id)) &&
      words.every((word) =>
        `${item.title} ${item.description} ${item.tags.join(" ")} ${item.source}`
          .toLowerCase()
          .includes(word),
      ),
  );
}
// Return a new array so React detects the update; existing IDs are removed, missing IDs are appended.
export function toggleSaved(saved: string[], id: string) {
  return saved.includes(id) ? saved.filter((value) => value !== id) : [...saved, id];
}

/** Contract for the future independently hosted service. No credentials or private keys belong here. */
export interface DevPulsePreferences {
  technologies: string[];
  priorityTechnologies: string[];
  experience: "Beginner" | "Intermediate" | "Advanced";
  discovery: "strict" | "related" | "explore";
  keywords: string[];
}
export const apiPaths = {
  feed: "/api/v1/feed",
  preferences: "/api/v1/preferences",
  technologies: "/api/v1/technologies",
  login: "/api/v1/auth/login",
  register: "/api/v1/auth/register",
  releases: "/api/v1/releases",
  weeklyDigest: "/api/v1/digests/weekly",
} as const;
