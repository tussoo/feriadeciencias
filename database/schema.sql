CREATE DATABASE IF NOT EXISTS mendia CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mendia;
CREATE TABLE conversations (id CHAR(36) PRIMARY KEY, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  conversation_id CHAR(36) NOT NULL,
  role ENUM('USER','ASSISTANT') NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  INDEX idx_messages_conversation_date (conversation_id, created_at)
);

CREATE TABLE knowledge_cache (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  question TEXT NOT NULL,
  normalized_question VARCHAR(1000) NOT NULL,
  answer TEXT NOT NULL,
  keywords VARCHAR(1000) NOT NULL,
  sources JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  uses_count INT UNSIGNED NOT NULL DEFAULT 0,
  UNIQUE KEY uq_knowledge_normalized_question (normalized_question),
  INDEX idx_knowledge_last_used (last_used_at)
);
