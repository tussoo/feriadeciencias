ALTER TABLE knowledge_cache
  ADD COLUMN normalized_question VARCHAR(1000) NOT NULL AFTER question,
  ADD UNIQUE KEY uq_knowledge_normalized_question (normalized_question);
