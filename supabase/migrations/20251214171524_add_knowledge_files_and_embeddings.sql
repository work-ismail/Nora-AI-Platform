/*
  # Knowledge Base Files and Embeddings

  1. New Tables
    - `knowledge_files`
      - `id` (uuid, primary key) - Unique file identifier
      - `organization_id` (uuid) - Organization that uploaded the file
      - `industry_id` (uuid, nullable) - Industry classification
      - `file_name` (text) - Original file name
      - `file_type` (text) - MIME type of the file
      - `file_size` (bigint) - File size in bytes
      - `storage_path` (text) - Path in Supabase storage
      - `category` (text) - File category (regulation, guide, template, etc.)
      - `tags` (text array) - Searchable tags
      - `description` (text, nullable) - File description
      - `uploaded_by` (uuid) - User who uploaded the file
      - `is_public` (boolean) - Whether file is publicly accessible
      - `created_at` (timestamptz) - Upload timestamp
      - `updated_at` (timestamptz) - Last update timestamp

    - `knowledge_embeddings`
      - `id` (uuid, primary key) - Unique embedding identifier
      - `file_id` (uuid) - Reference to knowledge_files
      - `chunk_index` (integer) - Index of the text chunk
      - `chunk_text` (text) - Original text chunk
      - `embedding` (vector(384)) - Text embedding vector
      - `created_at` (timestamptz) - Creation timestamp

  2. Storage
    - Create `knowledge-files` bucket for file storage

  3. Security
    - Enable RLS on all tables
    - Users can view files from their organization or public files
    - Users can upload files to their organization
    - Users can only delete their own uploads
    - Embeddings inherit file permissions

  4. Indexes
    - Add index on file_id for embeddings
    - Add index on organization_id and industry_id for files
    - Add GIN index on tags for fast searching
*/

-- Enable pgvector extension if not already enabled
CREATE EXTENSION IF NOT EXISTS vector;

-- Create knowledge_files table
CREATE TABLE IF NOT EXISTS knowledge_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  industry_id uuid REFERENCES industries(id) ON DELETE SET NULL,
  file_name text NOT NULL,
  file_type text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  storage_path text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  tags text[] DEFAULT '{}',
  description text,
  uploaded_by uuid REFERENCES users(id) ON DELETE SET NULL,
  is_public boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create knowledge_embeddings table
CREATE TABLE IF NOT EXISTS knowledge_embeddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id uuid NOT NULL REFERENCES knowledge_files(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  chunk_text text NOT NULL,
  embedding vector(384),
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_knowledge_files_org ON knowledge_files(organization_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_files_industry ON knowledge_files(industry_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_files_tags ON knowledge_files USING gin(tags);
CREATE INDEX IF NOT EXISTS idx_knowledge_embeddings_file ON knowledge_embeddings(file_id);

-- Enable RLS
ALTER TABLE knowledge_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_embeddings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for knowledge_files
CREATE POLICY "Users can view files from their organization or public files"
  ON knowledge_files FOR SELECT
  TO authenticated
  USING (
    is_public = true OR
    organization_id IN (
      SELECT organization_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert files to their organization"
  ON knowledge_files FOR INSERT
  TO authenticated
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM users WHERE id = auth.uid()
    ) AND
    uploaded_by = auth.uid()
  );

CREATE POLICY "Users can update their own files"
  ON knowledge_files FOR UPDATE
  TO authenticated
  USING (uploaded_by = auth.uid())
  WITH CHECK (uploaded_by = auth.uid());

CREATE POLICY "Users can delete their own files"
  ON knowledge_files FOR DELETE
  TO authenticated
  USING (uploaded_by = auth.uid());

-- RLS Policies for knowledge_embeddings
CREATE POLICY "Users can view embeddings for accessible files"
  ON knowledge_embeddings FOR SELECT
  TO authenticated
  USING (
    file_id IN (
      SELECT id FROM knowledge_files
      WHERE is_public = true OR
      organization_id IN (
        SELECT organization_id FROM users WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert embeddings for their files"
  ON knowledge_embeddings FOR INSERT
  TO authenticated
  WITH CHECK (
    file_id IN (
      SELECT id FROM knowledge_files WHERE uploaded_by = auth.uid()
    )
  );

CREATE POLICY "Users can delete embeddings for their files"
  ON knowledge_embeddings FOR DELETE
  TO authenticated
  USING (
    file_id IN (
      SELECT id FROM knowledge_files WHERE uploaded_by = auth.uid()
    )
  );

-- Create storage bucket for knowledge files
INSERT INTO storage.buckets (id, name, public)
VALUES ('knowledge-files', 'knowledge-files', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Users can upload files to their organization folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'knowledge-files' AND
    (storage.foldername(name))[1] IN (
      SELECT organization_id::text FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view files from their organization or public files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'knowledge-files' AND
    (
      (storage.foldername(name))[1] IN (
        SELECT organization_id::text FROM users WHERE id = auth.uid()
      ) OR
      EXISTS (
        SELECT 1 FROM knowledge_files
        WHERE storage_path = name AND is_public = true
      )
    )
  );

CREATE POLICY "Users can delete their own files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'knowledge-files' AND
    (storage.foldername(name))[1] IN (
      SELECT organization_id::text FROM users WHERE id = auth.uid()
    )
  );