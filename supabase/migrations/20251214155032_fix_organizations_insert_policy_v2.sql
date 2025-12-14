/*
  # Fix Organizations INSERT Policy (v2)

  ## Issue
  RLS policy violation when inserting into organizations table despite policy existing.

  ## Solution
  Recreate the INSERT policy with explicit authentication check and ensure
  the policy is properly configured for authenticated users.

  ## Changes
  1. Drop and recreate INSERT policy with explicit auth check
  2. Add missing SELECT policy for users viewing organization members
*/

-- Drop existing INSERT policy
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;

-- Recreate with explicit authentication check
CREATE POLICY "Authenticated users can create organizations"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) IS NOT NULL
  );

-- Ensure users can view other users in their organization
-- This policy was missing from previous migrations
DROP POLICY IF EXISTS "Users can view users in their organization" ON users;

CREATE POLICY "Users can view users in their organization"
  ON users FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM users 
      WHERE id = (select auth.uid())
    )
  );
