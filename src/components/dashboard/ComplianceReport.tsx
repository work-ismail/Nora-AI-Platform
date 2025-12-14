import React, { useState, useEffect } from 'react';
import { FileText, Download, CheckCircle, AlertCircle, Clock, Printer, Sparkles, X, Calendar, TrendingUp, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface NORAStep {
  id: string;
  step_number: number;
  title: string;
  requirements: any[];
}

interface RequirementEvidence {
  requirement_index: number;
  feedback: string;
  evidence_url: string;
  evidence_metadata: any;
  status: string;
}

interface StepReport {
  step: NORAStep;
  progress: any;
  evidence: RequirementEvidence[];
  completionRate: number;
}

export default function ComplianceReport() {
  const { userProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<StepReport[]>([]);
  const [organization, setOrganization] = useState<any>(null);
  const [overallCompletion, setOverallCompletion] = useState(0);
  const [aiReport, setAiReport] = useState<string>('');
  const [generatingAI, setGeneratingAI] = useState(false);
  const [showAIReport, setShowAIReport] = useState(false);
  const [savedReports, setSavedReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'current' | 'saved'>('current');

  useEffect(() => {
    loadReportData();
    loadSavedReports();
  }, []);

  const loadReportData = async () => {
    if (!userProfile?.organization_id) return;

    try {
      const { data: orgData } = await supabase
        .from('organizations')
        .select('*, industries(name)')
        .eq('id', userProfile.organization_id)
        .single();

      setOrganization(orgData);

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

      if (stepsData && progressData && evidenceData) {
        const reportData: StepReport[] = stepsData.map((step: NORAStep) => {
          const stepProgress = progressData.find((p: any) => p.nora_step_id === step.id);
          const stepEvidence = evidenceData.filter((e: any) => e.nora_step_id === step.id);

          const totalRequirements = step.requirements?.length || 0;
          const completedRequirements = stepEvidence.filter((e: any) => e.status === 'completed').length;
          const completionRate = totalRequirements > 0 ? (completedRequirements / totalRequirements) * 100 : 0;

          return {
            step,
            progress: stepProgress,
            evidence: stepEvidence,
            completionRate: Math.round(completionRate),
          };
        });

        setReport(reportData);

        const totalSteps = reportData.length;
        const avgCompletion = reportData.reduce((sum, r) => sum + r.completionRate, 0) / totalSteps;
        setOverallCompletion(Math.round(avgCompletion));
      }
    } catch (error) {
      console.error('Error loading report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSavedReports = async () => {
    if (!userProfile?.organization_id) return;

    try {
      const { data, error } = await supabase
        .from('compliance_reports')
        .select('*, users(full_name, email)')
        .eq('organization_id', userProfile.organization_id)
        .order('generated_at', { ascending: false });

      if (!error && data) {
        setSavedReports(data);
      }
    } catch (error) {
      console.error('Error loading saved reports:', error);
    }
  };

  const deleteReport = async (reportId: string) => {
    if (!confirm('Are you sure you want to delete this report?')) return;

    try {
      const { error } = await supabase
        .from('compliance_reports')
        .delete()
        .eq('id', reportId);

      if (error) throw error;

      setSavedReports(prev => prev.filter(r => r.id !== reportId));
      if (selectedReport?.id === reportId) {
        setSelectedReport(null);
        setViewMode('current');
      }
    } catch (error) {
      console.error('Error deleting report:', error);
      alert('Failed to delete report. Please try again.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const generateAIReport = async () => {
    if (!organization) return;

    setGeneratingAI(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-compliance-report`;

      const steps = report.map(r => ({
        step_number: r.step.step_number,
        name: r.step.title,
        status: r.progress?.status || 'not_started',
        completed_at: r.progress?.completed_at,
      }));

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          organizationName: organization.name,
          industryName: organization.industries?.name,
          steps,
          overallProgress: overallCompletion,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate AI report');
      }

      const data = await response.json();
      setAiReport(data.report);
      setShowAIReport(true);
    } catch (error) {
      console.error('Error generating AI report:', error);
      alert('Failed to generate AI report. Please try again.');
    } finally {
      setGeneratingAI(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50';
      case 'in_progress':
        return 'text-blue-600 bg-blue-50';
      case 'under_review':
        return 'text-yellow-600 bg-yellow-50';
      default:
        return 'text-slate-600 bg-slate-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4" />;
      case 'in_progress':
        return <Clock className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Generating compliance report...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">NORA Compliance Reports</h2>
          <p className="text-slate-600 mt-1">View current status and historical compliance reports</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={generateAIReport}
            disabled={generatingAI}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-4 h-4" />
            {generatingAI ? 'Generating...' : 'AI Report'}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      <div className="flex gap-2 print:hidden">
        <button
          onClick={() => { setViewMode('current'); setSelectedReport(null); }}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            viewMode === 'current'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Current Status
        </button>
        <button
          onClick={() => setViewMode('saved')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            viewMode === 'saved'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Saved Reports ({savedReports.length})
        </button>
      </div>

      {viewMode === 'saved' && !selectedReport && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedReports.length === 0 ? (
            <div className="col-span-full text-center py-12 bg-slate-50 rounded-lg">
              <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-600">No saved reports yet</p>
              <p className="text-sm text-slate-500 mt-1">Generate a report from Step 10 to create your first compliance report</p>
            </div>
          ) : (
            savedReports.map((report) => (
              <div
                key={report.id}
                className="bg-white border border-slate-200 rounded-lg p-5 hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setSelectedReport(report)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4 text-slate-600" />
                      <span className="text-sm text-slate-600">
                        {new Date(report.generated_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="text-3xl font-bold text-blue-600 mb-1">
                      {report.overall_completion}%
                    </div>
                    <p className="text-xs text-slate-600">Overall Completion</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteReport(report.id); }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete report"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-green-50 rounded p-2">
                    <div className="font-bold text-green-700">{report.completed_steps}</div>
                    <div className="text-green-600">Completed</div>
                  </div>
                  <div className="bg-blue-50 rounded p-2">
                    <div className="font-bold text-blue-700">{report.in_progress_steps}</div>
                    <div className="text-blue-600">In Progress</div>
                  </div>
                  <div className="bg-slate-50 rounded p-2">
                    <div className="font-bold text-slate-700">{report.not_started_steps}</div>
                    <div className="text-slate-600">Not Started</div>
                  </div>
                </div>
                {report.users && (
                  <p className="text-xs text-slate-500 mt-3 border-t border-slate-100 pt-3">
                    Generated by {report.users.full_name || report.users.email}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {viewMode === 'saved' && selectedReport && (
        <div className="space-y-6">
          <button
            onClick={() => setSelectedReport(null)}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium print:hidden"
          >
            ← Back to all reports
          </button>

          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="mb-6 pb-6 border-b border-slate-200">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{organization?.name}</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Industry: {organization?.industries?.name || 'N/A'}
                  </p>
                  <p className="text-sm text-slate-600 flex items-center gap-1 mt-1">
                    <Calendar className="w-4 h-4" />
                    Report Generated: {new Date(selectedReport.generated_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-bold text-blue-600">{selectedReport.overall_completion}%</div>
                  <p className="text-sm text-slate-600 mt-1">Overall Completion</p>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="font-semibold text-slate-900 mb-3">Summary Overview</h4>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-600 mb-1">Total Steps</p>
                  <p className="text-2xl font-bold text-slate-900">{selectedReport.total_steps}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <p className="text-sm text-green-600 mb-1">Completed</p>
                  <p className="text-2xl font-bold text-green-700">{selectedReport.completed_steps}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-sm text-blue-600 mb-1">In Progress</p>
                  <p className="text-2xl font-bold text-blue-700">{selectedReport.in_progress_steps}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-600 mb-1">Not Started</p>
                  <p className="text-2xl font-bold text-slate-900">{selectedReport.not_started_steps}</p>
                </div>
              </div>
            </div>

            {selectedReport.key_actions && selectedReport.key_actions.length > 0 && (
              <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-5">
                <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  Key Actions & Recommendations
                </h4>
                <ul className="space-y-2">
                  {selectedReport.key_actions.map((action: string, index: number) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedReport.report_data?.steps && (
              <div className="space-y-4">
                <h4 className="font-semibold text-slate-900">Step-by-Step Progress</h4>
                {selectedReport.report_data.steps.map((step: any) => (
                  <div key={step.step_number} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                            Step {step.step_number}
                          </span>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            step.status === 'completed' ? 'bg-green-100 text-green-700' :
                            step.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {step.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                        <h5 className="font-medium text-slate-900">{step.title}</h5>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-bold text-blue-600">{step.completion_rate}%</div>
                        <p className="text-xs text-slate-600">
                          {step.completed_requirements}/{step.total_requirements} Requirements
                        </p>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 mt-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${step.completion_rate}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'current' && (
      <div className="bg-white border border-slate-200 rounded-lg p-6 print:border-0">
        <div className="mb-6 pb-6 border-b border-slate-200">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-xl font-bold text-slate-900">{organization?.name}</h3>
              <p className="text-sm text-slate-600 mt-1">
                Industry: {organization?.industries?.name || 'N/A'}
              </p>
              <p className="text-sm text-slate-600">
                Registration: {organization?.registration_number || 'N/A'}
              </p>
              <p className="text-sm text-slate-600">
                Report Generated: {new Date().toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
            <div className="text-right">
              <div className="text-4xl font-bold text-blue-600">{overallCompletion}%</div>
              <p className="text-sm text-slate-600 mt-1">Overall Completion</p>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h4 className="font-semibold text-slate-900 mb-3">Summary Overview</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-sm text-slate-600 mb-1">Total Steps</p>
              <p className="text-2xl font-bold text-slate-900">{report.length}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-green-600 mb-1">Completed</p>
              <p className="text-2xl font-bold text-green-700">
                {report.filter(r => r.progress?.status === 'completed').length}
              </p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-600 mb-1">In Progress</p>
              <p className="text-2xl font-bold text-blue-700">
                {report.filter(r => r.progress?.status === 'in_progress').length}
              </p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-sm text-slate-600 mb-1">Not Started</p>
              <p className="text-2xl font-bold text-slate-900">
                {report.filter(r => !r.progress || r.progress.status === 'not_started').length}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h4 className="font-semibold text-slate-900">Detailed Step Analysis</h4>

          {report.map((stepReport) => {
            const requirements = stepReport.step.requirements || [];
            const totalReqs = requirements.length;
            const completedReqs = stepReport.evidence.filter(e => e.status === 'completed').length;
            const inProgressReqs = stepReport.evidence.filter(e => e.status === 'in_progress').length;

            return (
              <div key={stepReport.step.id} className="border border-slate-200 rounded-lg p-5 print:break-inside-avoid">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                        Step {stepReport.step.step_number}
                      </span>
                      {stepReport.progress && (
                        <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(stepReport.progress.status)}`}>
                          {getStatusIcon(stepReport.progress.status)}
                          {stepReport.progress.status.replace('_', ' ').toUpperCase()}
                        </span>
                      )}
                    </div>
                    <h5 className="font-semibold text-slate-900">{stepReport.step.title}</h5>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600">{stepReport.completionRate}%</div>
                    <p className="text-xs text-slate-600 mt-1">{completedReqs}/{totalReqs} Requirements</p>
                  </div>
                </div>

                {totalReqs > 0 && (
                  <div className="space-y-3 mt-4">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <div className="flex-1 bg-slate-100 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${stepReport.completionRate}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid gap-2">
                      {requirements.map((req: any, index: number) => {
                        const evidence = stepReport.evidence.find(e => e.requirement_index === index);
                        const hasEvidence = evidence && evidence.evidence_url;

                        return (
                          <div key={index} className="bg-slate-50 rounded p-3">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <p className="text-sm font-medium text-slate-900 flex-1">{req.requirement}</p>
                              <div className="flex items-center gap-2">
                                {hasEvidence && (
                                  <FileText className="w-4 h-4 text-blue-600" title="Evidence attached" />
                                )}
                                {evidence && (
                                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(evidence.status)}`}>
                                    {evidence.status}
                                  </span>
                                )}
                              </div>
                            </div>
                            {evidence?.feedback && (
                              <p className="text-xs text-slate-600 mt-1 pl-3 border-l-2 border-slate-300">
                                {evidence.feedback}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200">
          <h4 className="font-semibold text-slate-900 mb-3">Recommendations</h4>
          <div className="space-y-2">
            {overallCompletion < 50 && (
              <div className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p>Focus on completing pending requirements to improve overall compliance rate.</p>
              </div>
            )}
            {report.filter(r => r.evidence.length === 0).length > 0 && (
              <div className="flex items-start gap-2 text-sm text-blue-700 bg-blue-50 p-3 rounded-lg">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p>
                  {report.filter(r => r.evidence.length === 0).length} step(s) have no evidence uploaded.
                  Start documenting your compliance efforts for these steps.
                </p>
              </div>
            )}
            {overallCompletion >= 80 && (
              <div className="flex items-start gap-2 text-sm text-green-700 bg-green-50 p-3 rounded-lg">
                <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p>Excellent progress! You are well on track for NORA certification.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {showAIReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-blue-600" />
                <h3 className="text-xl font-bold text-slate-900">AI-Generated Compliance Report</h3>
              </div>
              <button
                onClick={() => setShowAIReport(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="prose prose-slate max-w-none">
                {aiReport.split('\n').map((paragraph, index) => {
                  if (paragraph.trim().startsWith('# ')) {
                    return <h1 key={index} className="text-3xl font-bold text-slate-900 mt-8 mb-4">{paragraph.replace('# ', '')}</h1>;
                  } else if (paragraph.trim().startsWith('## ')) {
                    return <h2 key={index} className="text-2xl font-bold text-slate-900 mt-6 mb-3">{paragraph.replace('## ', '')}</h2>;
                  } else if (paragraph.trim().startsWith('### ')) {
                    return <h3 key={index} className="text-xl font-semibold text-slate-800 mt-4 mb-2">{paragraph.replace('### ', '')}</h3>;
                  } else if (paragraph.trim().startsWith('- ')) {
                    return <li key={index} className="text-slate-700 ml-4">{paragraph.replace('- ', '')}</li>;
                  } else if (paragraph.trim().startsWith('* ')) {
                    return <li key={index} className="text-slate-700 ml-4">{paragraph.replace('* ', '')}</li>;
                  } else if (paragraph.trim()) {
                    return <p key={index} className="text-slate-700 mb-3">{paragraph}</p>;
                  }
                  return <br key={index} />;
                })}
              </div>
            </div>
            <div className="p-6 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setShowAIReport(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const blob = new Blob([aiReport], { type: 'text/markdown' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `NORA_AI_Report_${organization.name}_${new Date().toISOString().split('T')[0]}.md`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
