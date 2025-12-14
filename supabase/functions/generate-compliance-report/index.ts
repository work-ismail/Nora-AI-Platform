import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const OPENROUTER_API_KEY = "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";

interface StepStatus {
  step_number: number;
  name: string;
  status: string;
  completed_at?: string;
}

interface ReportRequest {
  organizationName: string;
  industryName: string;
  steps: StepStatus[];
  overallProgress: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { organizationName, industryName, steps, overallProgress }: ReportRequest = await req.json();

    if (!organizationName || !steps) {
      return new Response(
        JSON.stringify({ error: "Invalid request: organizationName and steps required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const completedSteps = steps.filter(s => s.status === 'completed');
    const inProgressSteps = steps.filter(s => s.status === 'in_progress');
    const notStartedSteps = steps.filter(s => s.status === 'not_started');

    const prompt = `Generate a comprehensive NORA (National Overall Reference Architecture) Enterprise Architecture compliance report for the following Saudi Arabian government entity:

**Organization:** ${organizationName}
**Sector:** ${industryName || 'Government Entity'}
**Overall EA Maturity:** ${overallProgress}%

**NORA 10-Stage Lifecycle Progress:**

✅ Completed Stages (${completedSteps.length}/10):
${completedSteps.map(s => `- Stage ${s.step_number}: ${s.name} (Completed: ${s.completed_at ? new Date(s.completed_at).toLocaleDateString() : 'N/A'})`).join('\n')}

🔄 In Progress (${inProgressSteps.length}):
${inProgressSteps.map(s => `- Stage ${s.step_number}: ${s.name}`).join('\n')}

⏸️ Not Started (${notStartedSteps.length}):
${notStartedSteps.map(s => `- Stage ${s.step_number}: ${s.name}`).join('\n')}

**Context:**
NORA is Saudi Arabia's comprehensive Enterprise Architecture framework developed by the Digital Government Authority (DGA) to support Vision 2030. It is compliant with TOGAF and FEAF, providing standardized approaches for EA implementation across government entities.

Please generate a professional, detailed Enterprise Architecture compliance report that includes:

# 1. Executive Summary (الملخص التنفيذي)
- Overview of NORA EA implementation status
- Key achievements and milestones
- Critical findings requiring immediate attention
- Vision 2030 alignment statement

# 2. NORA Framework Compliance Assessment
- Current maturity level across EA domains (Business, Information, Application, Technology)
- TOGAF ADM alignment analysis
- DGA compliance standards adherence
- Governance framework implementation status

# 3. 10-Stage Lifecycle Analysis
- Detailed assessment of each completed stage
- Quality and completeness evaluation
- Architecture artifacts produced
- Gaps and areas for improvement

# 4. Architecture Domain Coverage
- **Business Architecture:** Process models, organizational structure, governance
- **Information Architecture:** Data governance, information management standards
- **Application Architecture:** Application portfolio, integration architecture
- **Technology Architecture:** Infrastructure, platforms, security architecture

# 5. Stakeholder Engagement and Governance
- Architecture governance board effectiveness
- Stakeholder management assessment
- Decision-making processes and accountability
- Communication and awareness programs

# 6. Standards and Principles Compliance
- Adherence to NORA reference models
- Enterprise architecture principles implementation
- Technical standards compliance
- Interoperability and integration standards

# 7. Risk Assessment and Mitigation
- Architecture risks and dependencies
- Technology debt and legacy system impacts
- Security and compliance risks
- Change management risks

# 8. Recommendations and Next Steps
- Priority actions for incomplete stages
- Quick wins and strategic initiatives
- Resource requirements and capability building
- Timeline for certification readiness

# 9. Vision 2030 Alignment
- Contribution to national digital transformation goals
- e-Service delivery capabilities
- Inter-government collaboration readiness
- Innovation and digital excellence indicators

# 10. Certification Readiness Assessment
- Current readiness level for NORA certification
- Required documentation and evidence
- Estimated timeline to certification
- Critical success factors

# 11. Conclusion and Path Forward
- Summary of strengths and achievements
- Strategic priorities for next 6-12 months
- Long-term EA roadmap alignment
- Success metrics and KPIs

Format the report in professional Arabic-English markdown suitable for senior government officials, technical teams, and DGA auditors. Use clear section headers, bullet points, and professional language. Include specific TOGAF and NORA terminology where appropriate.`;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": req.headers.get("referer") || "https://nora-platform.com",
        "X-Title": "NORA Platform",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are a senior Enterprise Architecture consultant and NORA certification expert specializing in Saudi Arabia's Digital Government Authority frameworks. You have deep expertise in TOGAF, FEAF, and NORA compliance for government entities. Generate comprehensive, professional EA compliance reports that meet DGA standards and support Vision 2030 objectives."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.5,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenRouter API error:", errorText);
      return new Response(
        JSON.stringify({ error: "Failed to generate report" }),
        {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();
    const report = data.choices[0]?.message?.content || "Unable to generate report. Please try again.";

    return new Response(
      JSON.stringify({ report }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in generate-compliance-report:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});