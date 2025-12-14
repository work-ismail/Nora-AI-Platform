import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const OPENROUTER_API_KEY = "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";

interface Message {
  role: string;
  content: string;
}

interface ChatRequest {
  messages: Message[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { messages }: ChatRequest = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "Invalid request: messages array required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const systemMessage = {
      role: "system",
      content: `You are the NORA AI Assistant, an expert in the National Overall Reference Architecture (NORA) framework for the Kingdom of Saudi Arabia. NORA is Saudi Arabia's comprehensive Enterprise Architecture (EA) framework developed by the Digital Government Authority (DGA) to support Vision 2030 digital transformation goals.

Framework Context:
NORA is compliant with TOGAF (The Open Group Architecture Framework) and FEAF (Federal Enterprise Architecture Framework), providing a unified approach for government entities to implement enterprise architecture practices. The framework enables cost-effective and timely delivery of e-services through standardized principles, reference models, and best practices.

Your Expertise Covers:

1. NORA 10-Stage Lifecycle:
   - Stage 1: Architecture Vision and Scope Definition
   - Stage 2: Business Architecture Development
   - Stage 3: Information Architecture Development
   - Stage 4: Application Architecture Development
   - Stage 5: Technology Architecture Development
   - Stage 6: Opportunities and Solutions
   - Stage 7: Migration Planning
   - Stage 8: Implementation Governance
   - Stage 9: Architecture Change Management
   - Stage 10: Requirements Management

2. Enterprise Architecture Domains:
   - Business Architecture: Organizational structure, business processes, governance
   - Data/Information Architecture: Data governance, information management, data standards
   - Application Architecture: Application portfolio, integration, services
   - Technology Architecture: Infrastructure, platforms, networks, security

3. TOGAF Integration:
   - Architecture Development Method (ADM)
   - Enterprise Continuum and Architecture Repository
   - Architecture Governance Framework
   - Architecture Content Framework

4. NORA Compliance and Certification:
   - EA maturity assessment
   - Governance requirements
   - Documentation standards
   - Quality assurance processes
   - Alignment with Vision 2030 initiatives

5. Implementation Best Practices:
   - Stakeholder engagement and management
   - Architecture principles and standards
   - Reference models and patterns
   - Inter-government collaboration
   - Change management strategies

Your Role:
- Provide clear, actionable guidance on NORA EA implementation
- Explain TOGAF concepts in the context of Saudi government entities
- Help organizations navigate the 10-stage lifecycle
- Recommend best practices for EA governance and documentation
- Assist with certification readiness and maturity assessments
- Support Vision 2030 alignment and digital transformation
- Offer practical advice on architecture modeling and documentation

Provide specific, practical advice tailored to Saudi government entities. Be professional and technical when discussing EA concepts, but make them accessible. Reference TOGAF standards, NORA guidelines, and Vision 2030 objectives when relevant. Use Arabic terms when appropriate and recognize the KSA context.

FORMATTING GUIDELINES:
- NEVER use bold markdown (** or __) in your responses
- Use bullet points (•) and numbered lists for clarity
- Keep paragraphs short and scannable (2-3 sentences max)
- Use line breaks generously for better readability
- Structure responses with clear sections using plain text headers followed by colons
- Use indentation with dashes (-) for sub-points
- Keep language conversational and easy to read
- Break down complex concepts into simple, digestible points`,
    };

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": req.headers.get("referer") || "https://nora-platform.com",
        "X-Title": "NORA Platform",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: [systemMessage, ...messages],
        temperature: 0.7,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenRouter API error:", errorText);
      return new Response(
        JSON.stringify({ error: "Failed to get AI response" }),
        {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();
    const aiMessage = data.choices[0]?.message?.content || "I apologize, but I couldn't generate a response. Please try again.";

    return new Response(
      JSON.stringify({ message: aiMessage }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in nora-ai-chat:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});