/*
  # Add Sample Templates and Knowledge Base Articles

  ## Overview
  Populates the NORA platform with industry-specific templates and knowledge base articles
  to help organizations get started quickly with their certification process.

  ## Changes
  1. Adds artifact templates for common document types across different industries
  2. Adds knowledge base articles covering NORA steps, best practices, and regulations
  3. Templates include policies, procedures, assessments, and plans
  4. Knowledge articles cover guides, best practices, examples, and FAQs

  ## Coverage
  - Banking & Finance specific templates
  - Healthcare specific templates
  - General templates applicable to all industries
  - Comprehensive knowledge base for each NORA step
*/

-- Get industry IDs for reference
DO $$
DECLARE
  banking_id uuid;
  healthcare_id uuid;
  energy_id uuid;
  step1_id uuid;
  step2_id uuid;
  step3_id uuid;
  step4_id uuid;
  step5_id uuid;
BEGIN
  -- Get industry IDs
  SELECT id INTO banking_id FROM industries WHERE name = 'Banking & Finance' LIMIT 1;
  SELECT id INTO healthcare_id FROM industries WHERE name = 'Healthcare' LIMIT 1;
  SELECT id INTO energy_id FROM industries WHERE name = 'Energy & Utilities' LIMIT 1;

  -- Get NORA step IDs
  SELECT id INTO step1_id FROM nora_steps WHERE step_number = 1 LIMIT 1;
  SELECT id INTO step2_id FROM nora_steps WHERE step_number = 2 LIMIT 1;
  SELECT id INTO step3_id FROM nora_steps WHERE step_number = 3 LIMIT 1;
  SELECT id INTO step4_id FROM nora_steps WHERE step_number = 4 LIMIT 1;
  SELECT id INTO step5_id FROM nora_steps WHERE step_number = 5 LIMIT 1;

  -- Insert artifact templates for Step 1 (Governance & Risk Management)
  INSERT INTO artifact_templates (industry_id, nora_step_id, title, artifact_type, template_content, description, is_active)
  VALUES
    (NULL, step1_id, 'Operational Resilience Governance Framework', 'framework',
     E'# Operational Resilience Governance Framework\n\n## 1. Purpose\nThis framework establishes the governance structure for operational resilience.\n\n## 2. Scope\nApplies to all operational units and functions.\n\n## 3. Governance Structure\n### 3.1 Board Responsibilities\n- Strategic oversight\n- Risk appetite approval\n- Resource allocation\n\n### 3.2 Management Committees\n- Operational Resilience Committee\n- Risk Management Committee\n\n## 4. Roles and Responsibilities\n[Define key roles]\n\n## 5. Reporting and Escalation\n[Define reporting lines]',
     'Comprehensive framework for operational resilience governance', true),
    
    (banking_id, step1_id, 'Financial Services Risk Assessment Template', 'assessment',
     E'# Risk Assessment for Financial Services\n\n## 1. Executive Summary\n[Summary of key findings]\n\n## 2. Assessment Scope\n- Critical business services\n- Technology infrastructure\n- Third-party dependencies\n\n## 3. Risk Identification\n### Operational Risks\n- System failures\n- Cyber threats\n- Data breaches\n\n### Financial Risks\n- Market disruption\n- Liquidity issues\n\n## 4. Risk Analysis\n[Risk ratings and impact analysis]\n\n## 5. Mitigation Strategies\n[Recommended actions]',
     'Banking-specific risk assessment template', true),

    (healthcare_id, step1_id, 'Healthcare Operational Risk Policy', 'policy',
     E'# Healthcare Operational Risk Management Policy\n\n## 1. Policy Statement\nCommitment to patient safety and operational continuity.\n\n## 2. Risk Categories\n- Patient care disruption\n- Medical equipment failure\n- Health information systems\n- Supply chain disruption\n\n## 3. Risk Management Process\n### 3.1 Risk Identification\n### 3.2 Risk Assessment\n### 3.3 Risk Treatment\n### 3.4 Monitoring and Review\n\n## 4. Responsibilities\n[Healthcare-specific roles]',
     'Policy tailored for healthcare operational risks', true);

  -- Insert artifact templates for Step 2 (Business Continuity Management)
  INSERT INTO artifact_templates (industry_id, nora_step_id, title, artifact_type, template_content, description, is_active)
  VALUES
    (NULL, step2_id, 'Business Impact Analysis Template', 'assessment',
     E'# Business Impact Analysis\n\n## 1. Introduction\nIdentify and prioritize critical business functions.\n\n## 2. Business Functions Inventory\n[List all business functions]\n\n## 3. Impact Assessment\n### For Each Function:\n- Maximum Tolerable Downtime (MTD)\n- Recovery Time Objective (RTO)\n- Recovery Point Objective (RPO)\n- Financial Impact\n- Reputational Impact\n- Regulatory Impact\n\n## 4. Dependencies\n- Technology dependencies\n- Personnel dependencies\n- Third-party dependencies\n\n## 5. Priority Classification\n[Critical, Important, Normal]',
     'Standard BIA template for all industries', true),

    (NULL, step2_id, 'Business Continuity Plan', 'plan',
     E'# Business Continuity Plan\n\n## 1. Plan Overview\n### Purpose\n### Scope\n### Assumptions\n\n## 2. Critical Business Functions\n[List and describe]\n\n## 3. Recovery Strategies\n### Technology Recovery\n### Workspace Recovery\n### Personnel Recovery\n\n## 4. Activation Procedures\n### Trigger Events\n### Notification Process\n### Declaration Authority\n\n## 5. Recovery Procedures\n[Step-by-step procedures]\n\n## 6. Communication Plan\n### Internal Communications\n### External Communications\n### Stakeholder Management',
     'Comprehensive business continuity plan template', true);

  -- Insert artifact templates for Step 3 (Incident Management)
  INSERT INTO artifact_templates (industry_id, nora_step_id, title, artifact_type, template_content, description, is_active)
  VALUES
    (NULL, step3_id, 'Incident Response Plan', 'plan',
     E'# Incident Response Plan\n\n## 1. Purpose and Scope\n\n## 2. Incident Classification\n### Severity Levels\n- Critical (P1)\n- High (P2)\n- Medium (P3)\n- Low (P4)\n\n## 3. Incident Response Team\n### Roles and Responsibilities\n- Incident Manager\n- Technical Lead\n- Communications Lead\n\n## 4. Response Procedures\n### Detection and Reporting\n### Assessment and Classification\n### Containment\n### Eradication\n### Recovery\n### Post-Incident Review\n\n## 5. Communication Protocols\n[Escalation paths and stakeholder communication]',
     'Standard incident response plan template', true);

  -- Insert knowledge base articles
  INSERT INTO knowledge_base (industry_id, nora_step_id, title, content, category, tags, is_public)
  VALUES
    (NULL, step1_id, 'Understanding NORA Governance Requirements', 
     E'# Understanding NORA Governance Requirements\n\nThe National Operational Resilience Assurance (NORA) framework requires organizations to establish robust governance structures.\n\n## Key Components:\n\n1. **Board-Level Oversight**: The board must take ultimate responsibility for operational resilience.\n\n2. **Clear Accountability**: Assign specific individuals to own resilience outcomes.\n\n3. **Risk Appetite**: Define and document acceptable levels of operational risk.\n\n4. **Regular Reporting**: Establish reporting mechanisms for resilience metrics.\n\n## Best Practices:\n\n- Integrate resilience into existing governance frameworks\n- Ensure adequate resources and budget allocation\n- Conduct regular governance reviews\n- Document all governance decisions\n\n## Common Challenges:\n\n- Siloed organizational structures\n- Lack of executive buy-in\n- Insufficient resources\n\n## Recommendations:\n\n1. Start with a gap assessment\n2. Engage senior leadership early\n3. Create cross-functional teams\n4. Build incremental improvements',
     'guide', ARRAY['governance', 'NORA', 'compliance'], true),

    (banking_id, step1_id, 'Banking Sector Governance Best Practices',
     E'# Banking Sector Governance Best Practices\n\nFinancial institutions in KSA must meet additional requirements from SAMA.\n\n## Regulatory Landscape:\n\n- SAMA Operational Risk Framework\n- SAMA Cyber Security Framework\n- Basel III Requirements\n- NORA Specifications\n\n## Banking-Specific Governance:\n\n1. **Three Lines of Defense Model**\n   - Business operations (1st line)\n   - Risk management (2nd line)\n   - Internal audit (3rd line)\n\n2. **Financial Stability Focus**\n   - Systemic risk considerations\n   - Capital adequacy requirements\n   - Stress testing requirements\n\n3. **Customer Protection**\n   - Service continuity obligations\n   - Customer communication requirements\n   - Compensation frameworks\n\n## Implementation Timeline:\n\n- Phase 1: Assessment and planning (2-3 months)\n- Phase 2: Framework development (3-4 months)\n- Phase 3: Implementation (6-12 months)\n- Phase 4: Testing and validation (3-6 months)',
     'best_practice', ARRAY['banking', 'SAMA', 'governance', 'finance'], true),

    (NULL, step2_id, 'Business Continuity Planning Fundamentals',
     E'# Business Continuity Planning Fundamentals\n\nA comprehensive guide to developing effective business continuity plans.\n\n## Core Concepts:\n\n**Recovery Time Objective (RTO)**: Maximum acceptable downtime\n**Recovery Point Objective (RPO)**: Maximum acceptable data loss\n**Maximum Tolerable Downtime (MTD)**: Point at which business viability is threatened\n\n## Planning Process:\n\n### 1. Business Impact Analysis\n- Identify critical functions\n- Assess dependencies\n- Determine recovery priorities\n\n### 2. Risk Assessment\n- Identify threats\n- Evaluate likelihood and impact\n- Prioritize scenarios\n\n### 3. Strategy Development\n- Define recovery strategies\n- Identify alternative arrangements\n- Establish resource requirements\n\n### 4. Plan Development\n- Document procedures\n- Define roles and responsibilities\n- Create contact lists\n\n### 5. Testing and Maintenance\n- Conduct regular exercises\n- Update based on changes\n- Train personnel\n\n## Common Pitfalls:\n\n- Plans are too complex\n- Lack of regular testing\n- Outdated contact information\n- Unrealistic recovery objectives',
     'guide', ARRAY['BCP', 'continuity', 'planning'], true),

    (NULL, step3_id, 'Incident Management Best Practices',
     E'# Incident Management Best Practices\n\n## Incident Lifecycle:\n\n1. **Detection**: Identify the incident quickly\n2. **Logging**: Record all relevant information\n3. **Categorization**: Classify by type and severity\n4. **Prioritization**: Determine urgency and impact\n5. **Response**: Execute appropriate actions\n6. **Resolution**: Restore normal operations\n7. **Closure**: Document and close formally\n8. **Review**: Learn and improve\n\n## Key Success Factors:\n\n### Clear Roles and Responsibilities\n- Incident Manager\n- Technical teams\n- Communications lead\n- Executive sponsor\n\n### Effective Communication\n- Internal stakeholders\n- External parties\n- Regulators\n- Customers\n\n### Documentation\n- Incident logs\n- Action tracking\n- Timeline reconstruction\n- Lessons learned\n\n## Metrics to Track:\n\n- Mean Time to Detect (MTTD)\n- Mean Time to Respond (MTTR)\n- Incident frequency\n- Customer impact\n- Financial impact\n\n## Post-Incident Activities:\n\n1. Conduct root cause analysis\n2. Identify improvement opportunities\n3. Update procedures and plans\n4. Share lessons learned\n5. Track remediation actions',
     'best_practice', ARRAY['incident', 'response', 'management'], true),

    (NULL, step4_id, 'Third-Party Risk Management FAQ',
     E'# Third-Party Risk Management FAQ\n\n## Q: Why is third-party risk management important for NORA?\n\nA: Third parties can be single points of failure. NORA requires understanding and managing these dependencies.\n\n## Q: What third parties should be assessed?\n\nA: Focus on those supporting critical business services:\n- Cloud service providers\n- Payment processors\n- Technology vendors\n- Outsourced operations\n\n## Q: How often should assessments be conducted?\n\nA: \n- Initial assessment before onboarding\n- Annual comprehensive reviews\n- Quarterly monitoring for critical vendors\n- Event-triggered reassessments\n\n## Q: What should be included in vendor contracts?\n\nA:\n- Service level agreements (SLAs)\n- Security and resilience requirements\n- Incident notification obligations\n- Audit rights\n- Exit and transition provisions\n\n## Q: How do we assess vendor resilience?\n\nA:\n- Request business continuity plans\n- Review disaster recovery capabilities\n- Assess financial stability\n- Evaluate security practices\n- Conduct on-site assessments for critical vendors\n\n## Q: What if a vendor does not meet requirements?\n\nA:\n- Document the gap\n- Request remediation plan\n- Implement compensating controls\n- Consider alternative vendors\n- Escalate to senior management',
     'faq', ARRAY['third-party', 'vendor', 'risk', 'outsourcing'], true),

    (NULL, step5_id, 'Testing and Exercise Program Guide',
     E'# Testing and Exercise Program Guide\n\n## Why Test?\n\n- Validate plan effectiveness\n- Build team confidence\n- Identify gaps\n- Meet regulatory requirements\n- Demonstrate preparedness\n\n## Types of Tests:\n\n### 1. Desktop Exercises\n**Purpose**: Discussion-based review\n**Duration**: 2-4 hours\n**Frequency**: Quarterly\n**Participants**: Key stakeholders\n\n### 2. Tabletop Exercises\n**Purpose**: Scenario-based discussion\n**Duration**: Half day\n**Frequency**: Semi-annually\n**Participants**: Cross-functional teams\n\n### 3. Functional Tests\n**Purpose**: Test specific components\n**Duration**: Variable\n**Frequency**: Quarterly\n**Participants**: Technical teams\n\n### 4. Full-Scale Exercises\n**Purpose**: Complete plan activation\n**Duration**: Full day or more\n**Frequency**: Annually\n**Participants**: All relevant personnel\n\n## Testing Program Elements:\n\n1. **Multi-Year Schedule**: Plan tests across all scenarios\n2. **Scenario Library**: Maintain realistic scenarios\n3. **Success Criteria**: Define measurable objectives\n4. **Observation and Evaluation**: Use trained observers\n5. **Improvement Tracking**: Document and track findings\n\n## Best Practices:\n\n- Start simple and build complexity\n- Include realistic complications\n- Test during business hours initially\n- Gradually add after-hours testing\n- Rotate participants\n- Test dependencies and third parties\n- Document everything',
     'guide', ARRAY['testing', 'exercises', 'validation', 'drills'], true);

END $$;
