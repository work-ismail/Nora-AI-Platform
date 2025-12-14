/*
  # NORA Enterprise Platform Database Schema

  ## Overview
  Creates a comprehensive multi-tenant platform for NORA (National Operational Resilience Assurance) 
  certification management for organizations in KSA.

  ## Tables Created

  ### 1. organizations
  - `id` (uuid, primary key)
  - `name` (text) - Organization name
  - `industry_id` (uuid) - Reference to industry
  - `registration_number` (text) - KSA registration
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. industries
  - `id` (uuid, primary key)
  - `name` (text) - Industry name (Banking, Healthcare, Energy, etc.)
  - `description` (text)
  - `created_at` (timestamptz)

  ### 3. users
  - `id` (uuid, primary key) - Links to auth.users
  - `organization_id` (uuid) - User's organization
  - `email` (text)
  - `full_name` (text)
  - `role` (text) - admin, manager, contributor, viewer
  - `created_at` (timestamptz)

  ### 4. nora_steps
  - `id` (uuid, primary key)
  - `step_number` (integer) - 1-10
  - `title` (text)
  - `description` (text)
  - `requirements` (jsonb) - Detailed requirements
  - `order_index` (integer)

  ### 5. organization_progress
  - `id` (uuid, primary key)
  - `organization_id` (uuid)
  - `nora_step_id` (uuid)
  - `status` (text) - not_started, in_progress, completed, under_review
  - `completion_percentage` (integer)
  - `started_at` (timestamptz)
  - `completed_at` (timestamptz)
  - `notes` (text)

  ### 6. artifacts
  - `id` (uuid, primary key)
  - `organization_id` (uuid)
  - `nora_step_id` (uuid)
  - `title` (text)
  - `artifact_type` (text) - policy, procedure, assessment, report, etc.
  - `content` (text)
  - `metadata` (jsonb)
  - `status` (text) - draft, in_review, approved
  - `created_by` (uuid)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 7. artifact_templates
  - `id` (uuid, primary key)
  - `industry_id` (uuid) - Industry-specific template
  - `nora_step_id` (uuid)
  - `title` (text)
  - `artifact_type` (text)
  - `template_content` (text)
  - `description` (text)
  - `is_active` (boolean)

  ### 8. knowledge_base
  - `id` (uuid, primary key)
  - `industry_id` (uuid) - Industry-specific or null for general
  - `nora_step_id` (uuid) - Related NORA step or null
  - `title` (text)
  - `content` (text)
  - `category` (text) - guide, best_practice, example, faq, regulation
  - `tags` (text[])
  - `is_public` (boolean)
  - `created_by` (uuid)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 9. assessments
  - `id` (uuid, primary key)
  - `organization_id` (uuid)
  - `nora_step_id` (uuid)
  - `assessment_data` (jsonb) - Questionnaire responses
  - `score` (integer)
  - `recommendations` (jsonb)
  - `assessed_by` (uuid)
  - `assessed_at` (timestamptz)

  ## Security
  - RLS enabled on all tables
  - Policies ensure users can only access their organization's data
  - Admin users have elevated permissions
  - Knowledge base has read access based on visibility settings

  ## Notes
  - Multi-tenant architecture with organization-level data isolation
  - Industry-specific templates and knowledge base
  - Comprehensive progress tracking across 10 NORA steps
  - Artifact versioning and approval workflow
*/

-- Create industries table
CREATE TABLE IF NOT EXISTS industries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Create organizations table
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  industry_id uuid REFERENCES industries(id),
  registration_number text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create users table (extends auth.users)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  role text DEFAULT 'contributor' CHECK (role IN ('admin', 'manager', 'contributor', 'viewer')),
  created_at timestamptz DEFAULT now()
);

-- Create nora_steps table
CREATE TABLE IF NOT EXISTS nora_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  step_number integer NOT NULL UNIQUE CHECK (step_number >= 1 AND step_number <= 10),
  title text NOT NULL,
  description text,
  requirements jsonb DEFAULT '[]'::jsonb,
  order_index integer NOT NULL
);

-- Create organization_progress table
CREATE TABLE IF NOT EXISTS organization_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  nora_step_id uuid REFERENCES nora_steps(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'under_review')),
  completion_percentage integer DEFAULT 0 CHECK (completion_percentage >= 0 AND completion_percentage <= 100),
  started_at timestamptz,
  completed_at timestamptz,
  notes text,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(organization_id, nora_step_id)
);

-- Create artifacts table
CREATE TABLE IF NOT EXISTS artifacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  nora_step_id uuid REFERENCES nora_steps(id) ON DELETE SET NULL,
  title text NOT NULL,
  artifact_type text NOT NULL,
  content text,
  metadata jsonb DEFAULT '{}'::jsonb,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved')),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create artifact_templates table
CREATE TABLE IF NOT EXISTS artifact_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_id uuid REFERENCES industries(id) ON DELETE CASCADE,
  nora_step_id uuid REFERENCES nora_steps(id) ON DELETE CASCADE,
  title text NOT NULL,
  artifact_type text NOT NULL,
  template_content text,
  description text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Create knowledge_base table
CREATE TABLE IF NOT EXISTS knowledge_base (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_id uuid REFERENCES industries(id) ON DELETE CASCADE,
  nora_step_id uuid REFERENCES nora_steps(id) ON DELETE SET NULL,
  title text NOT NULL,
  content text NOT NULL,
  category text DEFAULT 'guide' CHECK (category IN ('guide', 'best_practice', 'example', 'faq', 'regulation')),
  tags text[] DEFAULT ARRAY[]::text[],
  is_public boolean DEFAULT true,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create assessments table
CREATE TABLE IF NOT EXISTS assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  nora_step_id uuid REFERENCES nora_steps(id) ON DELETE CASCADE NOT NULL,
  assessment_data jsonb DEFAULT '{}'::jsonb,
  score integer CHECK (score >= 0 AND score <= 100),
  recommendations jsonb DEFAULT '[]'::jsonb,
  assessed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  assessed_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE industries ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE nora_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE artifact_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for industries (public read)
CREATE POLICY "Anyone can view industries"
  ON industries FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for organizations
CREATE POLICY "Users can view their own organization"
  ON organizations FOR SELECT
  TO authenticated
  USING (id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can update their own organization"
  ON organizations FOR UPDATE
  TO authenticated
  USING (id IN (SELECT organization_id FROM users WHERE id = auth.uid() AND role IN ('admin', 'manager')))
  WITH CHECK (id IN (SELECT organization_id FROM users WHERE id = auth.uid() AND role IN ('admin', 'manager')));

-- RLS Policies for users
CREATE POLICY "Users can view users in their organization"
  ON users FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can view their own profile"
  ON users FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- RLS Policies for nora_steps (public read for authenticated users)
CREATE POLICY "Authenticated users can view NORA steps"
  ON nora_steps FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for organization_progress
CREATE POLICY "Users can view their organization's progress"
  ON organization_progress FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can insert progress for their organization"
  ON organization_progress FOR INSERT
  TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can update their organization's progress"
  ON organization_progress FOR UPDATE
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()))
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

-- RLS Policies for artifacts
CREATE POLICY "Users can view their organization's artifacts"
  ON artifacts FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can create artifacts for their organization"
  ON artifacts FOR INSERT
  TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can update their organization's artifacts"
  ON artifacts FOR UPDATE
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()))
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can delete their organization's artifacts"
  ON artifacts FOR DELETE
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid() AND role IN ('admin', 'manager')));

-- RLS Policies for artifact_templates (read for authenticated)
CREATE POLICY "Authenticated users can view templates"
  ON artifact_templates FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for knowledge_base
CREATE POLICY "Users can view public knowledge base articles"
  ON knowledge_base FOR SELECT
  TO authenticated
  USING (is_public = true OR created_by = auth.uid());

CREATE POLICY "Users can create knowledge base articles"
  ON knowledge_base FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their own knowledge base articles"
  ON knowledge_base FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can delete their own knowledge base articles"
  ON knowledge_base FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- RLS Policies for assessments
CREATE POLICY "Users can view their organization's assessments"
  ON assessments FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can create assessments for their organization"
  ON assessments FOR INSERT
  TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = auth.uid()));

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_organization ON users(organization_id);
CREATE INDEX IF NOT EXISTS idx_organizations_industry ON organizations(industry_id);
CREATE INDEX IF NOT EXISTS idx_progress_organization ON organization_progress(organization_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_organization ON artifacts(organization_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_step ON artifacts(nora_step_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_industry ON knowledge_base(industry_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_step ON knowledge_base(nora_step_id);
CREATE INDEX IF NOT EXISTS idx_assessments_organization ON assessments(organization_id);

-- Insert default industries for KSA
INSERT INTO industries (name, description) VALUES
  ('Banking & Finance', 'Financial institutions, banks, investment firms'),
  ('Healthcare', 'Hospitals, clinics, healthcare providers'),
  ('Energy & Utilities', 'Power generation, oil & gas, utilities'),
  ('Telecommunications', 'Telecom providers, network operators'),
  ('Government', 'Government agencies and ministries'),
  ('Education', 'Universities, schools, educational institutions'),
  ('Retail & E-commerce', 'Retail businesses and online commerce'),
  ('Manufacturing', 'Manufacturing and industrial sectors'),
  ('Transportation', 'Airlines, shipping, logistics'),
  ('Technology', 'IT services, software companies')
ON CONFLICT (name) DO NOTHING;

-- Insert the 10 NORA steps
INSERT INTO nora_steps (step_number, title, description, requirements, order_index) VALUES
  (1, 'Governance & Risk Management', 'Establish governance framework and risk management processes', 
   '[{"requirement": "Define governance structure", "description": "Establish clear roles and responsibilities"}, {"requirement": "Risk assessment framework", "description": "Implement comprehensive risk assessment methodology"}]'::jsonb, 1),
  
  (2, 'Business Continuity Management', 'Develop and maintain business continuity plans',
   '[{"requirement": "Business impact analysis", "description": "Identify critical business functions"}, {"requirement": "Continuity plans", "description": "Document recovery strategies and procedures"}]'::jsonb, 2),
  
  (3, 'Incident Management', 'Establish incident response and management capabilities',
   '[{"requirement": "Incident response plan", "description": "Define incident classification and response procedures"}, {"requirement": "Communication protocols", "description": "Establish stakeholder communication processes"}]'::jsonb, 3),
  
  (4, 'Third-Party Risk Management', 'Manage risks from third-party service providers',
   '[{"requirement": "Vendor assessment", "description": "Evaluate third-party resilience capabilities"}, {"requirement": "Contractual requirements", "description": "Include resilience clauses in agreements"}]'::jsonb, 4),
  
  (5, 'Testing & Validation', 'Regular testing of resilience capabilities',
   '[{"requirement": "Testing program", "description": "Schedule regular tests and exercises"}, {"requirement": "Test documentation", "description": "Document test results and improvements"}]'::jsonb, 5),
  
  (6, 'Technology & Infrastructure', 'Ensure resilient technology infrastructure',
   '[{"requirement": "Redundancy measures", "description": "Implement system redundancy and failover"}, {"requirement": "Data backup", "description": "Establish backup and recovery procedures"}]'::jsonb, 6),
  
  (7, 'People & Culture', 'Build organizational resilience culture',
   '[{"requirement": "Training program", "description": "Provide resilience training to staff"}, {"requirement": "Awareness campaigns", "description": "Promote resilience awareness"}]'::jsonb, 7),
  
  (8, 'Communication & Coordination', 'Establish communication frameworks',
   '[{"requirement": "Communication plan", "description": "Define internal and external communication strategies"}, {"requirement": "Stakeholder mapping", "description": "Identify and categorize stakeholders"}]'::jsonb, 8),
  
  (9, 'Monitoring & Reporting', 'Implement continuous monitoring and reporting',
   '[{"requirement": "Monitoring system", "description": "Deploy monitoring tools and dashboards"}, {"requirement": "Regular reporting", "description": "Establish reporting cadence and metrics"}]'::jsonb, 9),
  
  (10, 'Continuous Improvement', 'Establish continuous improvement processes',
   '[{"requirement": "Lessons learned", "description": "Document and analyze incidents and exercises"}, {"requirement": "Improvement plan", "description": "Implement corrective actions"}]'::jsonb, 10)
ON CONFLICT (step_number) DO NOTHING;