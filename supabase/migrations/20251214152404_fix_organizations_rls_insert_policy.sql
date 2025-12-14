/*
  # Fix Organizations Table RLS Policies

  ## Issue
  Users cannot create organizations during onboarding because there's no INSERT policy.

  ## Solution
  Add an INSERT policy that allows authenticated users to create organizations.
  This is needed for the onboarding flow where new users create their organization.

  ## Changes
  1. Add INSERT policy for authenticated users to create organizations
  2. Keep existing SELECT and UPDATE policies
*/

-- Allow authenticated users to create organizations
CREATE POLICY "Authenticated users can create organizations"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (true);
