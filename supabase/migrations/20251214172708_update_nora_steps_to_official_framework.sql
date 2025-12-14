/*
  # Update NORA Steps to Official Framework

  1. Changes
    - Updates all 10 NORA steps to match the official NORA EA methodology from Saudi Arabia's Digital Government Authority
    - Aligns with the National Overall Reference Architecture (NORA) guideline V1.0
    
  2. The 10 Official NORA Stages
    1. Develop EA Project Strategy - Define project scope, objectives, and strategic alignment
    2. Develop EA Project Plan - Create detailed project plans with timelines and resources
    3. Analyze Current State - Document and analyze existing enterprise architecture
    4. Develop EA Framework - Establish the EA framework and governance structure
    5. Build Reference Models - Create reference models for business, data, applications, and technology
    6. Build Current Architecture - Document the current state architecture in detail
    7. Build Target Architecture - Design the future state architecture
    8. Develop Transition Plan - Create roadmap from current to target state
    9. Develop Management Plan - Establish EA governance and management processes
    10. Execute and Maintain - Implement changes and maintain EA continuously

  3. Notes
    - These stages follow the official NORA methodology as defined by the Digital Government Authority of Saudi Arabia
    - Each stage builds upon the previous one in a structured approach
    - This aligns with Vision 2030 objectives for digital government transformation
*/

-- Update NORA steps to match official framework
UPDATE nora_steps SET 
  title = 'Develop EA Project Strategy',
  description = 'Define the enterprise architecture project scope, objectives, and ensure strategic alignment with organizational goals and Vision 2030'
WHERE step_number = 1;

UPDATE nora_steps SET 
  title = 'Develop EA Project Plan',
  description = 'Create a detailed project plan including timelines, resources, deliverables, and stakeholder engagement strategies'
WHERE step_number = 2;

UPDATE nora_steps SET 
  title = 'Analyze Current State',
  description = 'Document and analyze the existing enterprise architecture including business processes, applications, data, and technology infrastructure'
WHERE step_number = 3;

UPDATE nora_steps SET 
  title = 'Develop EA Framework',
  description = 'Establish the enterprise architecture framework, governance structure, principles, and standards aligned with NORA guidelines'
WHERE step_number = 4;

UPDATE nora_steps SET 
  title = 'Build Reference Models',
  description = 'Create reference models covering business architecture, data architecture, application architecture, and technology architecture'
WHERE step_number = 5;

UPDATE nora_steps SET 
  title = 'Build Current Architecture',
  description = 'Document the current state architecture in detail using the established framework and reference models'
WHERE step_number = 6;

UPDATE nora_steps SET 
  title = 'Build Target Architecture',
  description = 'Design the future state architecture that addresses gaps and aligns with strategic objectives and NORA standards'
WHERE step_number = 7;

UPDATE nora_steps SET 
  title = 'Develop Transition Plan',
  description = 'Create a comprehensive roadmap for transitioning from current to target architecture including priorities, sequencing, and dependencies'
WHERE step_number = 8;

UPDATE nora_steps SET 
  title = 'Develop Management Plan',
  description = 'Establish enterprise architecture governance processes, roles and responsibilities, and ongoing management procedures'
WHERE step_number = 9;

UPDATE nora_steps SET 
  title = 'Execute and Maintain',
  description = 'Implement the planned changes and establish continuous monitoring, maintenance, and improvement of the enterprise architecture'
WHERE step_number = 10;