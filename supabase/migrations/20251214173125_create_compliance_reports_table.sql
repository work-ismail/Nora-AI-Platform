/*
  # Create Compliance Reports Table

  1. New Tables
    - `compliance_reports`
      - `id` (uuid, primary key)
      - `organization_id` (uuid, foreign key to organizations)
      - `report_data` (jsonb) - Contains full report statistics and data
      - `overall_completion` (integer) - Overall completion percentage (0-100)
      - `total_steps` (integer) - Total number of steps
      - `completed_steps` (integer) - Number of completed steps
      - `in_progress_steps` (integer) - Number of in-progress steps
      - `not_started_steps` (integer) - Number of not started steps
      - `key_actions` (jsonb) - Array of key recommended actions
      - `generated_by` (uuid, foreign key to users)
      - `generated_at` (timestamptz) - Timestamp of report generation
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `compliance_reports` table
    - Add policies for organizations to manage their own reports
    
  3. Notes
    - Reports are snapshots of compliance status at a specific point in time
    - Can be used to track progress over time
    - Key actions provide actionable insights for improving compliance
*/

-- Create compliance_reports table
CREATE TABLE IF NOT EXISTS compliance_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  report_data jsonb DEFAULT '{}'::jsonb,
  overall_completion integer DEFAULT 0 CHECK (overall_completion >= 0 AND overall_completion <= 100),
  total_steps integer DEFAULT 0,
  completed_steps integer DEFAULT 0,
  in_progress_steps integer DEFAULT 0,
  not_started_steps integer DEFAULT 0,
  key_actions jsonb DEFAULT '[]'::jsonb,
  generated_by uuid REFERENCES users(id),
  generated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE compliance_reports ENABLE ROW LEVEL SECURITY;

-- Policy: Organizations can view their own reports
CREATE POLICY "Organizations can view own reports"
  ON compliance_reports FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM users WHERE id = auth.uid()
    )
  );

-- Policy: Organizations can create their own reports
CREATE POLICY "Organizations can create own reports"
  ON compliance_reports FOR INSERT
  TO authenticated
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM users WHERE id = auth.uid()
    )
  );

-- Policy: Organizations can delete their own reports
CREATE POLICY "Organizations can delete own reports"
  ON compliance_reports FOR DELETE
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM users WHERE id = auth.uid()
    )
  );

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_compliance_reports_organization_id ON compliance_reports(organization_id);
CREATE INDEX IF NOT EXISTS idx_compliance_reports_generated_at ON compliance_reports(generated_at DESC);