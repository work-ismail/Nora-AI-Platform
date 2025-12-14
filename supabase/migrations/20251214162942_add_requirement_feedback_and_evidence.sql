/*
  # Add Requirement Feedback and Evidence Tracking

  ## Overview
  Creates a table to track user feedback and evidence for each requirement within NORA steps.
  Allows organizations to document how they meet each specific requirement with supporting evidence.

  ## New Tables

  ### requirement_evidence
  - `id` (uuid, primary key) - Unique identifier
  - `organization_id` (uuid) - Reference to organization
  - `nora_step_id` (uuid) - Reference to NORA step
  - `requirement_index` (integer) - Index of requirement in the requirements JSONB array
  - `feedback` (text) - User's feedback on how they meet the requirement
  - `evidence_url` (text) - URL or path to evidence document/file
  - `evidence_metadata` (jsonb) - Additional metadata about the evidence (filename, type, size, etc.)
  - `status` (text) - Status of requirement: pending, in_progress, completed
  - `created_by` (uuid) - User who created the record
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - RLS enabled on requirement_evidence table
  - Users can only access evidence for their organization
  - Unique constraint to prevent duplicate entries for same requirement

  ## Notes
  - Each requirement in a NORA step can have one evidence record per organization
  - Evidence can be updated as organizations refine their compliance approach
  - Supports tracking compliance progress at a granular requirement level
*/

-- Create requirement_evidence table
CREATE TABLE IF NOT EXISTS requirement_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  nora_step_id uuid REFERENCES nora_steps(id) ON DELETE CASCADE NOT NULL,
  requirement_index integer NOT NULL CHECK (requirement_index >= 0),
  feedback text DEFAULT '',
  evidence_url text,
  evidence_metadata jsonb DEFAULT '{}'::jsonb,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(organization_id, nora_step_id, requirement_index)
);

-- Enable Row Level Security
ALTER TABLE requirement_evidence ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view evidence for their organization
CREATE POLICY "Users can view their organization's requirement evidence"
  ON requirement_evidence FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

-- RLS Policy: Users can insert evidence for their organization
CREATE POLICY "Users can create requirement evidence for their organization"
  ON requirement_evidence FOR INSERT
  TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

-- RLS Policy: Users can update their organization's evidence
CREATE POLICY "Users can update their organization's requirement evidence"
  ON requirement_evidence FOR UPDATE
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()))
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

-- RLS Policy: Admins and managers can delete evidence
CREATE POLICY "Managers can delete their organization's requirement evidence"
  ON requirement_evidence FOR DELETE
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid() AND role IN ('admin', 'manager')));

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_requirement_evidence_organization ON requirement_evidence(organization_id);
CREATE INDEX IF NOT EXISTS idx_requirement_evidence_step ON requirement_evidence(nora_step_id);
CREATE INDEX IF NOT EXISTS idx_requirement_evidence_org_step ON requirement_evidence(organization_id, nora_step_id);
