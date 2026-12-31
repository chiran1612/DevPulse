-- Create the table storing each reader's saved AI analysis for an article preview.
CREATE TABLE article_analyses (
  -- Reader who owns this personalized analysis; deleting the user removes their saved analyses.
  user_id UUID NOT NULL REFERENCES users ON DELETE CASCADE,
  -- Article preview being analyzed; deleting the article removes its saved analyses.
  content_id UUID NOT NULL REFERENCES content_items ON DELETE CASCADE,
  -- Plain-text summary capped to match ArticleAnalysis @Size(max = 700).
  summary VARCHAR(700) NOT NULL,
  -- JSON array of key concept tags, constrained below to match @Size(min = 1, max = 5).
  key_concepts JSONB NOT NULL CHECK (
    -- Reject JSON objects, strings, numbers, booleans, or null; only arrays are allowed.
    jsonb_typeof(key_concepts) = 'array'
    -- Require between 1 and 5 concept items in the array.
    AND jsonb_array_length(key_concepts) BETWEEN 1 AND 5
  -- Close the CHECK constraint on key_concepts.
  ),
  -- Personalized relevance note capped to match ArticleAnalysis @Size(max = 500).
  why_it_matters VARCHAR(500) NOT NULL,
  -- Suggested next hands-on step capped to match ArticleAnalysis @Size(max = 500).
  what_to_learn_next VARCHAR(500) NOT NULL,
  -- Timestamp of the latest generation or regeneration, defaulting to the insert time.
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Enforce at most one saved analysis per (user, article) pair for atomic upserts.
  PRIMARY KEY (user_id, content_id)
-- Close the CREATE TABLE statement.
);
