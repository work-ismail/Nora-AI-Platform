import React, { useState, useEffect } from 'react';
import { ArrowLeft, CheckSquare, FileText, BookOpen, Save, Link as LinkIcon, CheckCircle, Upload, Download, X, FileBarChart } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Requirement {
  requirement: string;
  description: string;
}

interface RequirementEvidence {
  id?: string;
  requirement_index: number;
  feedback: string;
  evidence_url: string;
  evidence_metadata?: {
    filename?: string;
    filesize?: number;
    filetype?: string;
  };
  status: string;
}

interface StepProgress {
  id: string;
  status: string;
  completion_percentage: number;
  notes: string | null;
}

interface NORAStep {
  id: string;
  step_number: number;
  title: string;
  description: string | null;
  requirements: Requirement[];
}

interface StepDetailProps {
  step: NORAStep;
  progress: StepProgress;
  onBack: () => void;
  onUpdate: () => void;
}

export default function StepDetail({ step, progress, onBack, onUpdate }: StepDetailProps) {
  const { userProfile } = useAuth();
  const [status, setStatus] = useState(progress?.status || 'not_started');
  const [completionPercentage, setCompletionPercentage] = useState(progress?.completion_percentage || 0);
  const [notes, setNotes] = useState(progress?.notes || '');
  const [saving, setSaving] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [knowledge, setKnowledge] = useState<any[]>([]);
  const [requirementEvidence, setRequirementEvidence] = useState<Map<number, RequirementEvidence>>(new Map());

  useEffect(() => {
    loadTemplates();
    loadKnowledge();
    loadRequirementEvidence();
  }, [step.id]);

  const loadTemplates = async () => {
    const { data: orgData } = await supabase
      .from('organizations')
      .select('industry_id')
      .eq('id', userProfile?.organization_id)
      .maybeSingle();

    const { data, error } = await supabase
      .from('artifact_templates')
      .select('*')
      .eq('nora_step_id', step.id)
      .eq('is_active', true)
      .or(`industry_id.eq.${orgData?.industry_id},industry_id.is.null`);

    if (!error && data) {
      setTemplates(data);
    }
  };

  const loadKnowledge = async () => {
    const { data: orgData } = await supabase
      .from('organizations')
      .select('industry_id')
      .eq('id', userProfile?.organization_id)
      .maybeSingle();

    const { data, error } = await supabase
      .from('knowledge_base')
      .select('*')
      .eq('nora_step_id', step.id)
      .eq('is_public', true)
      .or(`industry_id.eq.${orgData?.industry_id},industry_id.is.null`)
      .limit(5);

    if (!error && data) {
      setKnowledge(data);
    }
  };

  const loadRequirementEvidence = async () => {
    if (!userProfile?.organization_id) return;

    const { data, error } = await supabase
      .from('requirement_evidence')
      .select('*')
      .eq('organization_id', userProfile.organization_id)
      .eq('nora_step_id', step.id);

    if (!error && data) {
      const evidenceMap = new Map<number, RequirementEvidence>();
      data.forEach((item: any) => {
        evidenceMap.set(item.requirement_index, {
          id: item.id,
          requirement_index: item.requirement_index,
          feedback: item.feedback || '',
          evidence_url: item.evidence_url || '',
          evidence_metadata: item.evidence_metadata || {},
          status: item.status || 'pending',
        });
      });
      setRequirementEvidence(evidenceMap);
    }
  };

  const updateRequirementEvidence = (index: number, field: 'feedback' | 'evidence_url' | 'status', value: string) => {
    setRequirementEvidence(prev => {
      const newMap = new Map(prev);
      const current = newMap.get(index) || {
        requirement_index: index,
        feedback: '',
        evidence_url: '',
        status: 'pending',
      };
      newMap.set(index, { ...current, [field]: value });
      return newMap;
    });
  };

  const handleFileUpload = async (index: number, file: File) => {
    if (!userProfile?.organization_id) return;

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${userProfile.organization_id}/${step.id}/${index}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('evidence-files')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('evidence-files')
        .getPublicUrl(filePath);

      updateRequirementEvidence(index, 'evidence_url', filePath);

      const evidence = requirementEvidence.get(index) || {
        requirement_index: index,
        feedback: '',
        evidence_url: filePath,
        status: 'pending',
      };

      const metadata = {
        filename: file.name,
        filesize: file.size,
        filetype: file.type,
      };

      await saveRequirementEvidence(index, filePath, metadata);
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Failed to upload file. Please try again.');
    }
  };

  const downloadEvidence = async (filePath: string, filename: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('evidence-files')
        .download(filePath);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Failed to download file. Please try again.');
    }
  };

  const removeEvidence = async (index: number, filePath: string) => {
    if (!confirm('Are you sure you want to remove this evidence file?')) return;

    try {
      const { error: deleteError } = await supabase.storage
        .from('evidence-files')
        .remove([filePath]);

      if (deleteError) throw deleteError;

      updateRequirementEvidence(index, 'evidence_url', '');
      await saveRequirementEvidence(index, '', {});
    } catch (error) {
      console.error('Error removing file:', error);
      alert('Failed to remove file. Please try again.');
    }
  };

  const saveRequirementEvidence = async (index: number, filePath?: string, metadata?: any) => {
    if (!userProfile?.organization_id) return;

    const evidence = requirementEvidence.get(index);
    if (!evidence) return;

    try {
      const evidenceData = {
        organization_id: userProfile.organization_id,
        nora_step_id: step.id,
        requirement_index: index,
        feedback: evidence.feedback,
        evidence_url: filePath !== undefined ? filePath : evidence.evidence_url,
        evidence_metadata: metadata !== undefined ? metadata : {},
        status: evidence.status,
        created_by: userProfile.id,
        updated_at: new Date().toISOString(),
      };

      if (evidence.id) {
        const { error } = await supabase
          .from('requirement_evidence')
          .update(evidenceData)
          .eq('id', evidence.id);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('requirement_evidence')
          .insert(evidenceData)
          .select()
          .single();

        if (error) throw error;
        if (data) {
          setRequirementEvidence(prev => {
            const newMap = new Map(prev);
            const current = newMap.get(index)!;
            newMap.set(index, { ...current, id: data.id });
            return newMap;
          });
        }
      }
    } catch (error) {
      console.error('Error saving requirement evidence:', error);
    }
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const updateData = {
        status,
        completion_percentage: completionPercentage,
        notes,
        updated_at: new Date().toISOString(),
      };

      if (status === 'in_progress' && !progress?.started_at) {
        Object.assign(updateData, { started_at: new Date().toISOString() });
      }

      if (status === 'completed') {
        Object.assign(updateData, {
          completed_at: new Date().toISOString(),
          completion_percentage: 100,
        });
        setCompletionPercentage(100);
      }

      const { error } = await supabase
        .from('organization_progress')
        .update(updateData)
        .eq('id', progress.id);

      if (error) throw error;

      onUpdate();
      onBack();
    } catch (error) {
      console.error('Error saving progress:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!userProfile?.organization_id) return;

    setGeneratingReport(true);

    try {
      const { data: stepsData } = await supabase
        .from('nora_steps')
        .select('*')
        .order('step_number');

      const { data: progressData } = await supabase
        .from('organization_progress')
        .select('*')
        .eq('organization_id', userProfile.organization_id);

      const { data: evidenceData } = await supabase
        .from('requirement_evidence')
        .select('*')
        .eq('organization_id', userProfile.organization_id);

      if (!stepsData || !progressData || !evidenceData) {
        throw new Error('Failed to fetch report data');
      }

      const reportSteps = stepsData.map((s: any) => {
        const stepProgress = progressData.find((p: any) => p.nora_step_id === s.id);
        const stepEvidence = evidenceData.filter((e: any) => e.nora_step_id === s.id);

        const totalRequirements = s.requirements?.length || 0;
        const completedRequirements = stepEvidence.filter((e: any) => e.status === 'completed').length;
        const completionRate = totalRequirements > 0 ? (completedRequirements / totalRequirements) * 100 : 0;

        return {
          step_number: s.step_number,
          title: s.title,
          status: stepProgress?.status || 'not_started',
          completion_rate: Math.round(completionRate),
          total_requirements: totalRequirements,
          completed_requirements: completedRequirements,
        };
      });

      const completedSteps = progressData.filter((p: any) => p.status === 'completed').length;
      const inProgressSteps = progressData.filter((p: any) => p.status === 'in_progress').length;
      const notStartedSteps = stepsData.length - completedSteps - inProgressSteps;
      const overallCompletion = Math.round(
        reportSteps.reduce((sum: number, s: any) => sum + s.completion_rate, 0) / stepsData.length
      );

      const keyActions = [];
      if (overallCompletion < 50) {
        keyActions.push('Accelerate progress on pending requirements to improve compliance rate');
      }
      if (reportSteps.filter((s: any) => s.completed_requirements === 0).length > 0) {
        keyActions.push('Begin documenting evidence for steps with no compliance documentation');
      }
      if (inProgressSteps > completedSteps) {
        keyActions.push('Focus on completing in-progress steps before starting new ones');
      }
      if (overallCompletion >= 80) {
        keyActions.push('Maintain current progress and prepare for final certification review');
      }

      const { error } = await supabase
        .from('compliance_reports')
        .insert({
          organization_id: userProfile.organization_id,
          report_data: { steps: reportSteps },
          overall_completion: overallCompletion,
          total_steps: stepsData.length,
          completed_steps: completedSteps,
          in_progress_steps: inProgressSteps,
          not_started_steps: notStartedSteps,
          key_actions: keyActions,
          generated_by: userProfile.id,
          generated_at: new Date().toISOString(),
        });

      if (error) throw error;

      alert('Compliance report generated successfully! View it in the NORA Reports section.');
      onUpdate();
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate compliance report. Please try again.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const requirements = Array.isArray(step.requirements) ? step.requirements : [];

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to all steps
      </button>

      <div>
        <div className="flex items-center gap-3 mb-2">
          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
            Step {step.step_number}
          </span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">{step.title}</h2>
        {step.description && (
          <p className="text-slate-600">{step.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-50 rounded-lg p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <CheckSquare className="w-5 h-5" />
              Requirements
            </h3>
            <div className="space-y-4">
              {requirements.length > 0 ? (
                requirements.map((req, index) => {
                  const evidence = requirementEvidence.get(index) || {
                    requirement_index: index,
                    feedback: '',
                    evidence_url: '',
                    status: 'pending',
                  };
                  const isCompleted = evidence.status === 'completed';

                  return (
                    <div key={index} className="bg-white rounded-lg p-5 border border-slate-200 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-slate-900">{req.requirement}</h4>
                            {isCompleted && (
                              <CheckCircle className="w-5 h-5 text-green-600" />
                            )}
                          </div>
                          <p className="text-sm text-slate-600">{req.description}</p>
                        </div>
                        <select
                          value={evidence.status}
                          onChange={(e) => updateRequirementEvidence(index, 'status', e.target.value)}
                          className="px-3 py-1 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">
                            Feedback
                          </label>
                          <textarea
                            value={evidence.feedback}
                            onChange={(e) => updateRequirementEvidence(index, 'feedback', e.target.value)}
                            placeholder="Describe how you meet this requirement..."
                            rows={3}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">
                            Evidence Document
                          </label>
                          {evidence.evidence_url ? (
                            <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                              <FileText className="w-5 h-5 text-slate-600" />
                              <span className="flex-1 text-sm text-slate-700 truncate">
                                {evidence.evidence_metadata?.filename || 'Evidence file'}
                              </span>
                              <button
                                onClick={() => downloadEvidence(evidence.evidence_url, evidence.evidence_metadata?.filename || 'evidence')}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Download"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => removeEvidence(index, evidence.evidence_url)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Remove"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 cursor-pointer transition-colors">
                                <Upload className="w-4 h-4 text-slate-600" />
                                <span className="text-sm text-slate-600">Upload File</span>
                                <input
                                  type="file"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleFileUpload(index, file);
                                  }}
                                  accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                                  className="hidden"
                                />
                              </label>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => saveRequirementEvidence(index)}
                          className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                        >
                          <Save className="w-4 h-4" />
                          Save Feedback
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-slate-500">No specific requirements defined yet.</p>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h3 className="font-semibold text-slate-900 mb-4">Update Progress</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="under_review">Under Review</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Completion: {completionPercentage}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={completionPercentage}
                  onChange={(e) => setCompletionPercentage(parseInt(e.target.value))}
                  className="w-full"
                  disabled={status === 'completed'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder="Add notes about your progress, challenges, or achievements..."
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Progress'}
              </button>

              {step.step_number === 10 && (
                <button
                  onClick={handleGenerateReport}
                  disabled={generatingReport}
                  className="w-full bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <FileBarChart className="w-4 h-4" />
                  {generatingReport ? 'Generating...' : 'Generate Compliance Report'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {templates.length > 0 && (
            <div className="bg-slate-50 rounded-lg p-6">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Templates ({templates.length})
              </h3>
              <div className="space-y-2">
                {templates.map((template) => (
                  <div
                    key={template.id}
                    className="bg-white rounded-lg p-3 border border-slate-200"
                  >
                    <h4 className="font-medium text-sm text-slate-900">{template.title}</h4>
                    <p className="text-xs text-slate-500 mt-1">{template.artifact_type}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {knowledge.length > 0 && (
            <div className="bg-slate-50 rounded-lg p-6">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Knowledge Base
              </h3>
              <div className="space-y-2">
                {knowledge.map((article) => (
                  <div
                    key={article.id}
                    className="bg-white rounded-lg p-3 border border-slate-200"
                  >
                    <h4 className="font-medium text-sm text-slate-900">{article.title}</h4>
                    <p className="text-xs text-slate-500 mt-1 capitalize">{article.category}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
