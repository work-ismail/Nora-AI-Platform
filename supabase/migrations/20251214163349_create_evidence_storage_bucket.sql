/*
  # Create Storage Bucket for Evidence Files

  ## Overview
  Creates a storage bucket for uploading and storing evidence files for NORA requirements.
  Users can upload documents, PDFs, images, and other files as proof of compliance.

  ## Storage Bucket

  ### evidence-files
  - Bucket for storing requirement evidence documents
  - Organized by organization_id/step_id/requirement_index/
  - Supports various file types (PDF, images, documents)
  - Files accessible only to users in the same organization

  ## Security
  - RLS policies ensure users can only access their organization's files
  - Upload size limits and file type restrictions applied
  - Automatic folder organization by organization and step

  ## Notes
  - Files are stored with unique names to prevent conflicts
  - Metadata stored in requirement_evidence table
  - Old files can be replaced by uploading new ones
*/

-- Create storage bucket for evidence files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'evidence-files',
  'evidence-files',
  false,
  10485760,
  ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
)
ON CONFLICT (id) DO NOTHING;

-- RLS Policy: Users can view files from their organization
CREATE POLICY "Users can view their organization's evidence files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'evidence-files' AND
    (storage.foldername(name))[1] IN (
      SELECT organization_id::text FROM users WHERE id = auth.uid()
    )
  );

-- RLS Policy: Users can upload files to their organization's folder
CREATE POLICY "Users can upload evidence files for their organization"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'evidence-files' AND
    (storage.foldername(name))[1] IN (
      SELECT organization_id::text FROM users WHERE id = auth.uid()
    )
  );

-- RLS Policy: Users can update their organization's files
CREATE POLICY "Users can update their organization's evidence files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'evidence-files' AND
    (storage.foldername(name))[1] IN (
      SELECT organization_id::text FROM users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    bucket_id = 'evidence-files' AND
    (storage.foldername(name))[1] IN (
      SELECT organization_id::text FROM users WHERE id = auth.uid()
    )
  );

-- RLS Policy: Managers can delete files from their organization
CREATE POLICY "Managers can delete their organization's evidence files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'evidence-files' AND
    (storage.foldername(name))[1] IN (
      SELECT organization_id::text FROM users WHERE id = auth.uid() AND role IN ('admin', 'manager')
    )
  );
