// Browser-safe display contracts and pure sample helpers. No server-only libraries or secrets belong here.
// Define the allowed values of ContentCategory.
export type ContentCategory = "Release" | "Security" | "GitHub Project" | "Tutorial" | "News";
// Define the ContentItem contract without adding runtime behavior.
export interface ContentItem {
  // Unique identifier used to address this record.
  id: string;
  // Human-readable title shown in the reading list.
  title: string;
  // Short source description shown beneath the title.
  description: string;
  // Name of the original content provider.
  source: string;
  // Original source address, not a DevPulse-generated article.
  url: string;
  // Technology names used for matching and display.
  tags: string[];
  // Content type used by the feed filters.
  category: ContentCategory;
  // Whether the source item deserves priority attention.
  important: boolean;
  // Explicitly marks illustrative content so it is not mistaken for live news.
  demo: boolean;
  // Publication time supplied by the original source.
  publishedAt?: string;
  // Explanation of the personalization match.
  why?: string;
  // Define the repository field, callback, or option in this contract.
  repository?: {
    // GitHub owner/repository name.
    full_name?: string;
    // Repository language reported by GitHub.
    language?: string;
    // Repository star count supplied by GitHub.
    stars?: number;
    // Repository fork count supplied by GitHub.
    forks?: number;
    // Repository update timestamp supplied by GitHub.
    updated_at?: string;
  // Close the preceding block or object.
  };
  // Define the release field, callback, or option in this contract.
  release?: { technology?: string; version?: string };
// Close the preceding block or object.
}
// Deliberately illustrative: no fabricated dates, versions, scores or repository metrics.
// Define the sample content field, callback, or option in this contract.
export const sampleContent: ContentItem[] = [
  // Begin the next record or block.
  {
    // Unique identifier used to address this record.
    id: "spring-release",
    // Human-readable title shown in the reading list.
    title: "Spring Boot release notes: what to review before upgrading",
    // Short source description shown beneath the title.
    description:
      // Short source description shown beneath the title.
      "Review dependency changes, migration guidance, and compatibility notes before your next Spring Boot upgrade.",
    // Name of the original content provider.
    source: "Spring Blog",
    // Original source address, not a DevPulse-generated article.
    url: "https://spring.io/blog",
    // Technology names used for matching and display.
    tags: ["Spring Boot", "Java"],
    // Content type used by the feed filters.
    category: "Release",
    // Whether the source item deserves priority attention.
    important: true,
    // Explicitly marks illustrative content so it is not mistaken for live news.
    demo: true,
  // Close the preceding block or object.
  },
  // Begin the next record or block.
  {
    // Unique identifier used to address this record.
    id: "java-security",
    // Human-readable title shown in the reading list.
    title: "Java security updates: a closer look at your dependencies",
    // Short source description shown beneath the title.
    description:
      // Short source description shown beneath the title.
      "A sample security briefing for your Java stack. Check official advisories and affected versions before taking action.",
    // Name of the original content provider.
    source: "OpenJDK",
    // Original source address, not a DevPulse-generated article.
    url: "https://openjdk.org/",
    // Technology names used for matching and display.
    tags: ["Java", "Application Security"],
    // Content type used by the feed filters.
    category: "Security",
    // Whether the source item deserves priority attention.
    important: true,
    // Explicitly marks illustrative content so it is not mistaken for live news.
    demo: true,
  // Close the preceding block or object.
  },
  // Begin the next record or block.
  {
    // Unique identifier used to address this record.
    id: "pg-performance",
    // Human-readable title shown in the reading list.
    title: "PostgreSQL query performance: beyond adding an index",
    // Short source description shown beneath the title.
    description:
      // Short source description shown beneath the title.
      "Explore query plans, index trade-offs, and the fundamentals of making database performance measurable.",
    // Name of the original content provider.
    source: "PostgreSQL",
    // Original source address, not a DevPulse-generated article.
    url: "https://www.postgresql.org/docs/current/performance-tips.html",
    // Technology names used for matching and display.
    tags: ["PostgreSQL", "Performance Engineering"],
    // Content type used by the feed filters.
    category: "Tutorial",
    // Whether the source item deserves priority attention.
    important: false,
    // Explicitly marks illustrative content so it is not mistaken for live news.
    demo: true,
  // Close the preceding block or object.
  },
  // Begin the next record or block.
  {
    // Unique identifier used to address this record.
    id: "spring-ai",
    // Human-readable title shown in the reading list.
    title: "Explore Spring AI for your next Java application",
    // Short source description shown beneath the title.
    description:
      // Short source description shown beneath the title.
      "A project discovery example for developers connecting Spring applications to AI models and tools.",
    // Name of the original content provider.
    source: "GitHub",
    // Original source address, not a DevPulse-generated article.
    url: "https://github.com/spring-projects/spring-ai",
    // Technology names used for matching and display.
    tags: ["Spring Boot", "Java", "Generative AI"],
    // Content type used by the feed filters.
    category: "GitHub Project",
    // Whether the source item deserves priority attention.
    important: false,
    // Explicitly marks illustrative content so it is not mistaken for live news.
    demo: true,
  // Close the preceding block or object.
  },
  // Begin the next record or block.
  {
    // Unique identifier used to address this record.
    id: "docker-build",
    // Human-readable title shown in the reading list.
    title: "Smaller Docker images, more predictable deployments",
    // Short source description shown beneath the title.
    description:
      // Short source description shown beneath the title.
      "Explore multi-stage builds and build cache strategies in the official Docker documentation.",
    // Name of the original content provider.
    source: "Docker Docs",
    // Original source address, not a DevPulse-generated article.
    url: "https://docs.docker.com/build/building/multi-stage/",
    // Technology names used for matching and display.
    tags: ["Docker"],
    // Content type used by the feed filters.
    category: "Tutorial",
    // Whether the source item deserves priority attention.
    important: false,
    // Explicitly marks illustrative content so it is not mistaken for live news.
    demo: true,
  // Close the preceding block or object.
  },
  // Begin the next record or block.
  {
    // Unique identifier used to address this record.
    id: "react-patterns",
    // Human-readable title shown in the reading list.
    title: "React rendering patterns worth revisiting",
    // Short source description shown beneath the title.
    description:
      // Short source description shown beneath the title.
      "An example reading-list item covering component purity, state, and rendering in React.",
    // Name of the original content provider.
    source: "React",
    // Original source address, not a DevPulse-generated article.
    url: "https://react.dev/learn",
    // Technology names used for matching and display.
    tags: ["React", "TypeScript"],
    // Content type used by the feed filters.
    category: "Tutorial",
    // Whether the source item deserves priority attention.
    important: false,
    // Explicitly marks illustrative content so it is not mistaken for live news.
    demo: true,
  // Close the preceding block or object.
  },
// Close the preceding list.
];
// Catalogue used by the preview/editor. The Java catalogue is seeded separately through Flyway metadata.
// Define the technology categories field, callback, or option in this contract.
export const technologyCategories: Record<string, string[]> = {
  // Set the programming languages option in this object.
  "Programming languages": [
    // Set the programming languages option in this object.
    "Java",
    // Set the programming languages option in this object.
    "JavaScript",
    // Set the programming languages option in this object.
    "TypeScript",
    // Set the programming languages option in this object.
    "Python",
    // Set the programming languages option in this object.
    "Go",
    // Set the programming languages option in this object.
    "Kotlin",
    // Set the programming languages option in this object.
    "C#",
    // Set the programming languages option in this object.
    "Rust",
  // Close the preceding list.
  ],
  // Define the backend field, callback, or option in this contract.
  Backend: [
    // Set the backend option in this object.
    "Spring Boot",
    // Set the backend option in this object.
    "Spring Security",
    // Set the backend option in this object.
    "Hibernate",
    // Set the backend option in this object.
    "JPA",
    // Set the backend option in this object.
    "Node.js",
    // Set the backend option in this object.
    "Django",
    // Set the backend option in this object.
    "FastAPI",
    // Set the backend option in this object.
    "Microservices",
    // Set the backend option in this object.
    "REST APIs",
    // Set the backend option in this object.
    "GraphQL",
  // Close the preceding list.
  ],
  // Define the databases field, callback, or option in this contract.
  Databases: ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch"],
  // Define the frontend field, callback, or option in this contract.
  Frontend: ["React", "Angular", "Vue", "Next.js"],
  // Set the dev ops & cloud option in this object.
  "DevOps & cloud": ["Docker", "Kubernetes", "AWS", "Azure", "Jenkins", "GitHub Actions"],
  // Define the ai field, callback, or option in this contract.
  AI: ["Generative AI", "LLMs", "RAG", "AI Agents", "MCP", "AI Coding Tools"],
  // Define the architecture field, callback, or option in this contract.
  Architecture: [
    // Set the architecture option in this object.
    "System Design",
    // Set the architecture option in this object.
    "Distributed Systems",
    // Set the architecture option in this object.
    "Event-Driven Architecture",
    // Set the architecture option in this object.
    "Performance Engineering",
    // Set the architecture option in this object.
    "Application Security",
  // Close the preceding list.
  ],
// Close the preceding block or object.
};
// Sample-only filtering: AND between filters and between search words; a word can match any text field.
// Live filtering and scoring happen in ContentService/RelevanceService, not this helper.
// Evaluate this part of the surrounding expression using the values shown here.
export function filterContent(
  // Define the items field, callback, or option in this contract.
  items: ContentItem[],
  // Define the options field, callback, or option in this contract.
  options: {
    // Define the topics field, callback, or option in this contract.
    topics: string[];
    // Define the strict field, callback, or option in this contract.
    strict: boolean;
    // Current search phrase shared by the dashboard pages.
    search: string;
    // Content type used by the feed filters.
    category?: string;
    // IDs of bookmarked items, shared across pages.
    saved?: string[] | undefined;
  // Close the preceding block or object.
  },
// Evaluate this part of the surrounding expression using the values shown here.
) {
  // Calculate or store words for the following steps.
  const words = options.search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  // Return the computed result to the caller.
  return items.filter(
    // Define the callback used by the surrounding render or operation.
    (item) =>
      // Require this condition as well as the preceding condition.
      (!options.strict || item.tags.some((tag) => options.topics.includes(tag))) &&
      // Require this condition as well as the preceding condition.
      (!options.category || options.category === "All" || item.category === options.category) &&
      // Require this condition as well as the preceding condition.
      (!options.saved || options.saved.includes(item.id)) &&
      // Define the callback used by the surrounding render or operation.
      words.every((word) =>
        // Evaluate this part of the surrounding expression using the values shown here.
        `${item.title} ${item.description} ${item.tags.join(" ")} ${item.source}`
          // Evaluate this part of the surrounding expression using the values shown here.
          .toLowerCase()
          // Apply includes to the preceding result to build the next value.
          .includes(word),
      // Close the preceding argument list.
      ),
  // Close the preceding argument list.
  );
// Close the preceding block or object.
}
// Return a new array so React detects the update; existing IDs are removed, missing IDs are appended.
// Evaluate this part of the surrounding expression using the values shown here.
export function toggleSaved(saved: string[], id: string) {
  // Return the computed result to the caller.
  return saved.includes(id) ? saved.filter((value) => value !== id) : [...saved, id];
// Close the preceding block or object.
}

/** Contract for the future independently hosted service. No credentials or private keys belong here. */
// Define the DevPulsePreferences contract without adding runtime behavior.
export interface DevPulsePreferences {
  // Followed technology names that drive feed eligibility.
  technologies: string[];
  // Selected technologies that receive additional ranking weight.
  priorityTechnologies: string[];
  // Selected experience level stored with the account preferences.
  experience: "Beginner" | "Intermediate" | "Advanced";
  // Controls strict, related, or exploratory topic matching.
  discovery: "strict" | "related" | "explore";
  // Custom terms used to match relevant content.
  keywords: string[];
// Close the preceding block or object.
}
// Evaluate this part of the surrounding expression using the values shown here.
export const apiPaths = {
  // Define the feed field, callback, or option in this contract.
  feed: "/api/v1/feed",
  // Define the preferences field, callback, or option in this contract.
  preferences: "/api/v1/preferences",
  // Followed technology names that drive feed eligibility.
  technologies: "/api/v1/technologies",
  // Define the login field, callback, or option in this contract.
  login: "/api/v1/auth/login",
  // Define the register field, callback, or option in this contract.
  register: "/api/v1/auth/register",
  // Define the releases field, callback, or option in this contract.
  releases: "/api/v1/releases",
  // Define the weekly digest field, callback, or option in this contract.
  weeklyDigest: "/api/v1/digests/weekly",
// Evaluate this part of the surrounding expression using the values shown here.
} as const;
