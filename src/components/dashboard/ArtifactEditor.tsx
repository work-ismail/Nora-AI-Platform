import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, FileText, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Artifact {
  id: string;
  title: string;
  artifact_type: string;
  content: string | null;
  status: string;
  nora_step_id: string | null;
}

interface Template {
  id: string;
  title: string;
  artifact_type: string;
  template_content: string | null;
  description: string | null;
}

interface NORAStep {
  id: string;
  step_number: number;
  title: string;
}

interface ArtifactEditorProps {
  artifact: Artifact | null;
  onClose: () => void;
}

export default function ArtifactEditor({ artifact, onClose }: ArtifactEditorProps) {
  const { userProfile } = useAuth();
  const [title, setTitle] = useState(artifact?.title || '');
  const [artifactType, setArtifactType] = useState(artifact?.artifact_type || 'policy');
  const [content, setContent] = useState(artifact?.content || '');
  const [status, setStatus] = useState(artifact?.status || 'draft');
  const [noraStepId, setNoraStepId] = useState(artifact?.nora_step_id || '');
  const [saving, setSaving] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [steps, setSteps] = useState<NORAStep[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);

  const artifactTypes = [
    { value: 'policy', label: 'Policy' },
    { value: 'procedure', label: 'Procedure' },
    { value: 'assessment', label: 'Assessment' },
    { value: 'report', label: 'Report' },
    { value: 'plan', label: 'Plan' },
    { value: 'checklist', label: 'Checklist' },
    { value: 'framework', label: 'Framework' },
    { value: 'guideline', label: 'Guideline' },
  ];

  useEffect(() => {
    loadSteps();
    if (!artifact) {
      loadTemplates();
    }
  }, []);

  const loadSteps = async () => {
    const { data, error } = await supabase
      .from('nora_steps')
      .select('id, step_number, title')
      .order('order_index');

    if (!error && data) {
      setSteps(data);
    }
  };

  const loadTemplates = async () => {
    const { data: orgData } = await supabase
      .from('organizations')
      .select('industry_id')
      .eq('id', userProfile?.organization_id)
      .maybeSingle();

    const { data, error } = await supabase
      .from('artifact_templates')
      .select('*')
      .eq('is_active', true)
      .or(`industry_id.eq.${orgData?.industry_id},industry_id.is.null`);

    if (!error && data) {
      setTemplates(data);
    }
  };

  const handleUseTemplate = (template: Template) => {
    setTitle(template.title);
    setArtifactType(template.artifact_type);
    setContent(template.template_content || '');
    setShowTemplates(false);
  };

  const handleSave = async () => {
    if (!title || !content) {
      alert('Please provide a title and content');
      return;
    }

    setSaving(true);

    try {
      const artifactData = {
        title,
        artifact_type: artifactType,
        content,
        status,
        nora_step_id: noraStepId || null,
        organization_id: userProfile?.organization_id,
        created_by: userProfile?.id,
      };

      if (artifact) {
        const { error } = await supabase
          .from('artifacts')
          .update({
            ...artifactData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', artifact.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('artifacts')
          .insert(artifactData);

        if (error) throw error;
      }

      onClose();
    } catch (error) {
      console.error('Error saving artifact:', error);
      alert('Failed to save artifact');
    } finally {
      setSaving(false);
    }
  };

  if (showTemplates) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => setShowTemplates(false)}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to editor
        </button>

        <div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Choose a Template</h3>
          <p className="text-sm text-slate-600">
            Start with an industry-specific template to accelerate your work
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((template) => (
            <button
              key={template.id}
              onClick={() => handleUseTemplate(template)}
              className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all text-left"
            >
              <div className="flex items-start gap-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <FileText className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-slate-900 mb-1">{template.title}</h4>
                  <p className="text-xs text-slate-500 mb-2 capitalize">
                    {template.artifact_type.replace('_', ' ')}
                  </p>
                  {template.description && (
                    <p className="text-sm text-slate-600 line-clamp-2">
                      {template.description}
                    </p>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onClose}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to artifacts
        </button>
        {!artifact && templates.length > 0 && (
          <button
            onClick={() => setShowTemplates(true)}
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            <Sparkles className="w-4 h-4" />
            Use Template
          </button>
        )}
      </div>

      <div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          {artifact ? 'Edit Artifact' : 'Create New Artifact'}
        </h3>
        <p className="text-sm text-slate-600">
          Create documentation and materials for your NORA certification
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Business Continuity Policy"
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Type
            </label>
            <select
              value={artifactType}
              onChange={(e) => setArtifactType(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {artifactTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Related NORA Step
            </label>
            <select
              value={noraStepId}
              onChange={(e) => setNoraStepId(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">None</option>
              {steps.map((step) => (
                <option key={step.id} value={step.id}>
                  Step {step.step_number}: {step.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="draft">Draft</option>
            <option value="in_review">In Review</option>
            <option value="approved">Approved</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Content
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={16}
            placeholder="Enter the content of your artifact..."
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Artifact'}
          </button>
          <button
            onClick={onClose}
            className="px-6 py-3 border border-slate-300 rounded-lg font-medium hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
