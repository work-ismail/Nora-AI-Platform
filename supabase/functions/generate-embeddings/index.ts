import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface EmbeddingRequest {
  file_id: string;
  text_content: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authorization header required" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { file_id, text_content }: EmbeddingRequest = await req.json();

    if (!file_id || !text_content) {
      return new Response(
        JSON.stringify({ error: "file_id and text_content are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Split text into chunks (max 512 tokens per chunk, roughly 400 words)
    const chunkSize = 2000;
    const chunks: string[] = [];
    
    for (let i = 0; i < text_content.length; i += chunkSize) {
      chunks.push(text_content.slice(i, i + chunkSize));
    }

    // Generate embeddings for each chunk
    const model = new Supabase.ai.Session("gte-small");
    const embeddings = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];

      try {
        const embedding = await model.run(chunk, {
          mean_pool: true,
          normalize: true
        });

        // Convert embedding to array format for pgvector
        const embeddingArray = Array.isArray(embedding)
          ? embedding
          : Array.from(embedding as ArrayLike<number>);

        embeddings.push({
          file_id,
          chunk_index: i,
          chunk_text: chunk,
          embedding: embeddingArray,
        });
      } catch (error) {
        console.error(`Error generating embedding for chunk ${i}:`, error);
      }
    }

    // Store embeddings in database
    const { error: insertError } = await supabaseClient
      .from("knowledge_embeddings")
      .insert(embeddings);

    if (insertError) {
      console.error("Error inserting embeddings:", insertError);
      return new Response(
        JSON.stringify({ error: "Failed to store embeddings" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        chunks_processed: embeddings.length 
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in generate-embeddings:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});