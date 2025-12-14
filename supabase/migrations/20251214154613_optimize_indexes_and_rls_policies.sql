/*
  # Optimize Database Performance and Security

  ## Overview
  This migration addresses performance and security issues identified in the database audit:
  1. Adds missing indexes for foreign keys
  2. Optimizes RLS policies to prevent re-evaluation of auth functions for each row

  ## Changes

  ### 1. Add Missing Foreign Key Indexes
  Indexes for foreign keys that were missing covering indexes:
  - artifact_templates: industry_id, nora_step_id
  - artifacts: created_by
  - assessments: assessed_by, nora_step_id
  - knowledge_base: created_by
  - organization_progress: nora_step_id

  ### 2. Optimize RLS Policies
  Replace `auth.uid()` with `(select auth.uid())` in all policies to prevent
  re-evaluation for each row, significantly improving query performance at scale.

  ## Performance Impact
  - Foreign key indexes: Faster JOIN operations and cascade operations
  - RLS optimization: Auth function called once per query instead of per row
*/

-- ============================================================================
-- Add Missing Foreign Key Indexes
-- ============================================================================

-- Indexes for artifact_templates
CREATE INDEX IF NOT EXISTS idx_artifact_templates_industry 
  ON artifact_templates(industry_id);

CREATE INDEX IF NOT EXISTS idx_artifact_templates_nora_step 
  ON artifact_templates(nora_step_id);

-- Indexes for artifacts
CREATE INDEX IF NOT EXISTS idx_artifacts_created_by 
  ON artifacts(created_by);

-- Indexes for assessments
CREATE INDEX IF NOT EXISTS idx_assessments_assessed_by 
  ON assessments(assessed_by);

CREATE INDEX IF NOT EXISTS idx_assessments_nora_step 
  ON assessments(nora_step_id);

-- Indexes for knowledge_base
CREATE INDEX IF NOT EXISTS idx_knowledge_base_created_by 
  ON knowledge_base(created_by);

-- Indexes for organization_progress
CREATE INDEX IF NOT EXISTS idx_organization_progress_nora_step 
  ON organization_progress(nora_step_id);

-- ============================================================================
-- Optimize RLS Policies - Replace auth.uid() with (select auth.uid())
-- ============================================================================

-- USERS TABLE POLICIES
DROP POLICY IF EXISTS "Users can insert their own profile" ON users;
DROP POLICY IF EXISTS "Users can read their own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;

CREATE POLICY "Users can insert their own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (id = (select auth.uid()));

CREATE POLICY "Users can read their own profile"
  ON users FOR SELECT
  TO authenticated
  USING (id = (select auth.uid()));

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

-- ORGANIZATIONS TABLE POLICIES
DROP POLICY IF EXISTS "Users can view their own organization" ON organizations;
DROP POLICY IF EXISTS "Users can update their own organization" ON organizations;

CREATE POLICY "Users can view their own organization"
  ON organizations FOR SELECT
  TO authenticated
  USING (id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

CREATE POLICY "Users can update their own organization"
  ON organizations FOR UPDATE
  TO authenticated
  USING (id IN (SELECT organization_id FROM users WHERE id = (select auth.uid()) AND role IN ('admin', 'manager')))
  WITH CHECK (id IN (SELECT organization_id FROM users WHERE id = (select auth.uid()) AND role IN ('admin', 'manager')));

-- ORGANIZATION_PROGRESS TABLE POLICIES
DROP POLICY IF EXISTS "Users can view their organization's progress" ON organization_progress;
DROP POLICY IF EXISTS "Users can insert progress for their organization" ON organization_progress;
DROP POLICY IF EXISTS "Users can update their organization's progress" ON organization_progress;

CREATE POLICY "Users can view their organization's progress"
  ON organization_progress FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

CREATE POLICY "Users can insert progress for their organization"
  ON organization_progress FOR INSERT
  TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

CREATE POLICY "Users can update their organization's progress"
  ON organization_progress FOR UPDATE
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())))
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

-- ARTIFACTS TABLE POLICIES
DROP POLICY IF EXISTS "Users can view their organization's artifacts" ON artifacts;
DROP POLICY IF EXISTS "Users can create artifacts for their organization" ON artifacts;
DROP POLICY IF EXISTS "Users can update their organization's artifacts" ON artifacts;
DROP POLICY IF EXISTS "Users can delete their organization's artifacts" ON artifacts;

CREATE POLICY "Users can view their organization's artifacts"
  ON artifacts FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

CREATE POLICY "Users can create artifacts for their organization"
  ON artifacts FOR INSERT
  TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

CREATE POLICY "Users can update their organization's artifacts"
  ON artifacts FOR UPDATE
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())))
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

CREATE POLICY "Users can delete their organization's artifacts"
  ON artifacts FOR DELETE
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid()) AND role IN ('admin', 'manager')));

-- KNOWLEDGE_BASE TABLE POLICIES
DROP POLICY IF EXISTS "Users can view public knowledge base articles" ON knowledge_base;
DROP POLICY IF EXISTS "Users can create knowledge base articles" ON knowledge_base;
DROP POLICY IF EXISTS "Users can update their own knowledge base articles" ON knowledge_base;
DROP POLICY IF EXISTS "Users can delete their own knowledge base articles" ON knowledge_base;

CREATE POLICY "Users can view public knowledge base articles"
  ON knowledge_base FOR SELECT
  TO authenticated
  USING (is_public = true OR created_by = (select auth.uid()));

CREATE POLICY "Users can create knowledge base articles"
  ON knowledge_base FOR INSERT
  TO authenticated
  WITH CHECK (created_by = (select auth.uid()));

CREATE POLICY "Users can update their own knowledge base articles"
  ON knowledge_base FOR UPDATE
  TO authenticated
  USING (created_by = (select auth.uid()))
  WITH CHECK (created_by = (select auth.uid()));

CREATE POLICY "Users can delete their own knowledge base articles"
  ON knowledge_base FOR DELETE
  TO authenticated
  USING (created_by = (select auth.uid()));

-- ASSESSMENTS TABLE POLICIES
DROP POLICY IF EXISTS "Users can view their organization's assessments" ON assessments;
DROP POLICY IF EXISTS "Users can create assessments for their organization" ON assessments;

CREATE POLICY "Users can view their organization's assessments"
  ON assessments FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

CREATE POLICY "Users can create assessments for their organization"
  ON assessments FOR INSERT
  TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM users WHERE id = (select auth.uid())));

-- ============================================================================
-- Analysis Notes
-- ============================================================================

/*
  UNUSED INDEX WARNINGS:
  The following indexes show as "unused" but this is expected for a new system:
  - idx_progress_organization
  - idx_artifacts_organization
  - idx_artifacts_step
  - idx_knowledge_industry
  - idx_knowledge_step
  - idx_assessments_organization
  - idx_users_organization
  - idx_organizations_industry
  
  These indexes will be used as the application scales and data grows.
  They are correctly placed on foreign keys and frequently queried columns.

  NON-MIGRATION CONFIGURATION ITEMS:
  The following issues require Supabase project settings changes (not migrations):
  
  1. Auth DB Connection Strategy:
     - Go to Project Settings > Database
     - Change connection pooler mode from fixed to percentage-based
  
  2. Leaked Password Protection:
     - Go to Authentication > Providers > Email
     - Enable "Prevent users from using passwords found in data breaches"
*/
