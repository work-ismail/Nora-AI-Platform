/*
  # Fix Users Table RLS Policies

  ## Issue
  The existing policies for the users table create infinite recursion by querying
  the users table within the policy condition itself.

  ## Solution
  Simplify policies to use only auth.uid() without self-referential queries.
  Users can always read and update their own profile.
  Organization-based access is handled at the application level.

  ## Changes
  1. Drop existing problematic policies
  2. Create simplified, non-recursive policies
  3. Allow users to insert their own record (for signup)
  4. Allow users to read their own record
  5. Allow users to update their own record
*/

-- Drop existing policies that cause recursion
DROP POLICY IF EXISTS "Users can view users in their organization" ON users;
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;

-- Create new simplified policies

-- Allow users to insert their own record during signup
CREATE POLICY "Users can insert their own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- Allow users to read their own profile
CREATE POLICY "Users can read their own profile"
  ON users FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Note: Organization-level user visibility will be handled at the application layer
-- to avoid recursive policy checks
