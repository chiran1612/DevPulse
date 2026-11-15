INSERT INTO technology_categories(name) VALUES ('Languages');
INSERT INTO technologies(name,category_id) SELECT 'Java',id FROM technology_categories WHERE name='Languages';
INSERT INTO technologies(name,category_id) SELECT 'JavaScript',id FROM technology_categories WHERE name='Languages';
INSERT INTO technologies(name,category_id) SELECT 'TypeScript',id FROM technology_categories WHERE name='Languages';
INSERT INTO technologies(name,category_id) SELECT 'Python',id FROM technology_categories WHERE name='Languages';
INSERT INTO technologies(name,category_id) SELECT 'Go',id FROM technology_categories WHERE name='Languages';
INSERT INTO technologies(name,category_id) SELECT 'Kotlin',id FROM technology_categories WHERE name='Languages';
INSERT INTO technologies(name,category_id) SELECT 'C#',id FROM technology_categories WHERE name='Languages';
INSERT INTO technologies(name,category_id) SELECT 'Rust',id FROM technology_categories WHERE name='Languages';
INSERT INTO technology_categories(name) VALUES ('Backend');
INSERT INTO technologies(name,category_id) SELECT 'Spring Boot',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'Spring Security',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'Hibernate',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'JPA',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'Node.js',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'Django',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'FastAPI',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'Microservices',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'REST APIs',id FROM technology_categories WHERE name='Backend';
INSERT INTO technologies(name,category_id) SELECT 'GraphQL',id FROM technology_categories WHERE name='Backend';
INSERT INTO technology_categories(name) VALUES ('Databases');
INSERT INTO technologies(name,category_id) SELECT 'PostgreSQL',id FROM technology_categories WHERE name='Databases';
INSERT INTO technologies(name,category_id) SELECT 'MySQL',id FROM technology_categories WHERE name='Databases';
INSERT INTO technologies(name,category_id) SELECT 'MongoDB',id FROM technology_categories WHERE name='Databases';
INSERT INTO technologies(name,category_id) SELECT 'Redis',id FROM technology_categories WHERE name='Databases';
INSERT INTO technologies(name,category_id) SELECT 'Elasticsearch',id FROM technology_categories WHERE name='Databases';
INSERT INTO technology_categories(name) VALUES ('Frontend');
INSERT INTO technologies(name,category_id) SELECT 'React',id FROM technology_categories WHERE name='Frontend';
INSERT INTO technologies(name,category_id) SELECT 'Angular',id FROM technology_categories WHERE name='Frontend';
INSERT INTO technologies(name,category_id) SELECT 'Vue',id FROM technology_categories WHERE name='Frontend';
INSERT INTO technologies(name,category_id) SELECT 'Next.js',id FROM technology_categories WHERE name='Frontend';
INSERT INTO technology_categories(name) VALUES ('DevOps');
INSERT INTO technologies(name,category_id) SELECT 'Docker',id FROM technology_categories WHERE name='DevOps';
INSERT INTO technologies(name,category_id) SELECT 'Kubernetes',id FROM technology_categories WHERE name='DevOps';
INSERT INTO technologies(name,category_id) SELECT 'AWS',id FROM technology_categories WHERE name='DevOps';
INSERT INTO technologies(name,category_id) SELECT 'Azure',id FROM technology_categories WHERE name='DevOps';
INSERT INTO technologies(name,category_id) SELECT 'Jenkins',id FROM technology_categories WHERE name='DevOps';
INSERT INTO technologies(name,category_id) SELECT 'GitHub Actions',id FROM technology_categories WHERE name='DevOps';
INSERT INTO technology_categories(name) VALUES ('AI');
INSERT INTO technologies(name,category_id) SELECT 'Generative AI',id FROM technology_categories WHERE name='AI';
INSERT INTO technologies(name,category_id) SELECT 'LLMs',id FROM technology_categories WHERE name='AI';
INSERT INTO technologies(name,category_id) SELECT 'RAG',id FROM technology_categories WHERE name='AI';
INSERT INTO technologies(name,category_id) SELECT 'AI Agents',id FROM technology_categories WHERE name='AI';
INSERT INTO technologies(name,category_id) SELECT 'MCP',id FROM technology_categories WHERE name='AI';
INSERT INTO technologies(name,category_id) SELECT 'AI Coding Tools',id FROM technology_categories WHERE name='AI';
INSERT INTO technology_categories(name) VALUES ('Architecture');
INSERT INTO technologies(name,category_id) SELECT 'System Design',id FROM technology_categories WHERE name='Architecture';
INSERT INTO technologies(name,category_id) SELECT 'Distributed Systems',id FROM technology_categories WHERE name='Architecture';
INSERT INTO technologies(name,category_id) SELECT 'Event-Driven Architecture',id FROM technology_categories WHERE name='Architecture';
INSERT INTO technologies(name,category_id) SELECT 'Performance Engineering',id FROM technology_categories WHERE name='Architecture';
INSERT INTO technologies(name,category_id) SELECT 'Application Security',id FROM technology_categories WHERE name='Architecture';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='Java' AND b.name='Spring Boot';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='Spring Boot' AND b.name='Java';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='Spring Boot' AND b.name='Spring Security';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='Spring Security' AND b.name='Spring Boot';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='React' AND b.name='TypeScript';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='TypeScript' AND b.name='React';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='Docker' AND b.name='Kubernetes';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='Kubernetes' AND b.name='Docker';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='Generative AI' AND b.name='LLMs';
INSERT INTO related_technologies SELECT a.id,b.id FROM technologies a,technologies b WHERE a.name='LLMs' AND b.name='Generative AI';
INSERT INTO content_sources(name,type,url,technology) VALUES
 ('Spring Blog','RSS','https://spring.io/blog.atom','Spring Boot'),
 ('PostgreSQL News','RSS','https://www.postgresql.org/news.rss','PostgreSQL'),
 ('DEV.to Java','DEVTO','https://dev.to/api/articles?tag=java&per_page=20','Java'),
 ('Hacker News','HN','https://hacker-news.firebaseio.com/v0/topstories.json',NULL),
 ('GitHub Java','GITHUB','https://api.github.com/search/repositories?q=language:java+stars:%3E100&sort=updated&per_page=20','Java'),
 ('Spring Boot Releases','RELEASE','https://api.github.com/repos/spring-projects/spring-boot/releases?per_page=10','Spring Boot'),
 ('React Releases','RELEASE','https://api.github.com/repos/facebook/react/releases?per_page=10','React'),
 ('Docker Releases','RELEASE','https://api.github.com/repos/moby/moby/releases?per_page=10','Docker'),
 ('Java Releases','RELEASE','https://api.github.com/repos/adoptium/temurin21-binaries/releases?per_page=10','Java'),
 ('Spring Security Advisories','OSV','https://api.osv.dev/v1/query','Spring Security');
