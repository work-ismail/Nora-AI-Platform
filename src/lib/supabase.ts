import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      industries: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          created_at: string;
        };
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          industry_id: string | null;
          registration_number: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          industry_id?: string | null;
          registration_number?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      users: {
        Row: {
          id: string;
          organization_id: string | null;
          email: string;
          full_name: string | null;
          role: string;
          created_at: string;
        };
        Insert: {
          id: string;
          organization_id?: string | null;
          email: string;
          full_name?: string | null;
          role?: string;
          created_at?: string;
        };
      };
      nora_steps: {
        Row: {
          id: string;
          step_number: number;
          title: string;
          description: string | null;
          requirements: any;
          order_index: number;
        };
      };
      organization_progress: {
        Row: {
          id: string;
          organization_id: string;
          nora_step_id: string;
          status: string;
          completion_percentage: number;
          started_at: string | null;
          completed_at: string | null;
          notes: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          nora_step_id: string;
          status?: string;
          completion_percentage?: number;
          started_at?: string | null;
          completed_at?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Update: {
          status?: string;
          completion_percentage?: number;
          completed_at?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
      };
      artifacts: {
        Row: {
          id: string;
          organization_id: string;
          nora_step_id: string | null;
          title: string;
          artifact_type: string;
          content: string | null;
          metadata: any;
          status: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          nora_step_id?: string | null;
          title: string;
          artifact_type: string;
          content?: string | null;
          metadata?: any;
          status?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      artifact_templates: {
        Row: {
          id: string;
          industry_id: string | null;
          nora_step_id: string | null;
          title: string;
          artifact_type: string;
          template_content: string | null;
          description: string | null;
          is_active: boolean;
          created_at: string;
        };
      };
      knowledge_base: {
        Row: {
          id: string;
          industry_id: string | null;
          nora_step_id: string | null;
          title: string;
          content: string;
          category: string;
          tags: string[];
          is_public: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          industry_id?: string | null;
          nora_step_id?: string | null;
          title: string;
          content: string;
          category?: string;
          tags?: string[];
          is_public?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      assessments: {
        Row: {
          id: string;
          organization_id: string;
          nora_step_id: string;
          assessment_data: any;
          score: number | null;
          recommendations: any;
          assessed_by: string | null;
          assessed_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          nora_step_id: string;
          assessment_data?: any;
          score?: number | null;
          recommendations?: any;
          assessed_by?: string | null;
          assessed_at?: string;
        };
      };
    };
  };
};
