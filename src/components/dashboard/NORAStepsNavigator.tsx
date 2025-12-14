import React, { useState, useEffect } from 'react';
import { ChevronRight, CheckCircle, Clock, Circle, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import StepDetail from './StepDetail';

interface NORAStep {
  id: string;
  step_number: number;
  title: string;
  description: string | null;
  requirements: any;
}

interface StepProgress {
  id: string;
  nora_step_id: string;
  status: string;
  completion_percentage: number;
  notes: string | null;
}

interface NORAStepsNavigatorProps {
  onProgressUpdate: () => void;
}

export default function NORAStepsNavigator({ onProgressUpdate }: NORAStepsNavigatorProps) {
  const { userProfile } = useAuth();
  const [steps, setSteps] = useState<NORAStep[]>([]);
  const [progress, setProgress] = useState<Record<string, StepProgress>>({});
  const [selectedStep, setSelectedStep] = useState<NORAStep | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStepsAndProgress();
  }, [userProfile]);

  const loadStepsAndProgress = async () => {
    setLoading(true);

    const { data: stepsData, error: stepsError } = await supabase
      .from('nora_steps')
      .select('*')
      .order('order_index');

    if (stepsError) {
      console.error('Error loading steps:', stepsError);
      setLoading(false);
      return;
    }

    const { data: progressData, error: progressError } = await supabase
      .from('organization_progress')
      .select('*')
      .eq('organization_id', userProfile?.organization_id);

    if (progressError) {
      console.error('Error loading progress:', progressError);
    }

    setSteps(stepsData || []);

    const progressMap: Record<string, StepProgress> = {};
    progressData?.forEach(p => {
      progressMap[p.nora_step_id] = p;
    });
    setProgress(progressMap);
    setLoading(false);
  };

  const getStatusIcon = (stepId: string) => {
    const stepProgress = progress[stepId];
    if (!stepProgress) return <Circle className="w-5 h-5 text-slate-300" />;

    switch (stepProgress.status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'in_progress':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case 'under_review':
        return <AlertCircle className="w-5 h-5 text-blue-600" />;
      default:
        return <Circle className="w-5 h-5 text-slate-300" />;
    }
  };

  const getStatusBadge = (stepId: string) => {
    const stepProgress = progress[stepId];
    if (!stepProgress) return null;

    const statusConfig = {
      completed: { bg: 'bg-green-100', text: 'text-green-700', label: 'Completed' },
      in_progress: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'In Progress' },
      under_review: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Under Review' },
      not_started: { bg: 'bg-slate-100', text: 'text-slate-600', label: 'Not Started' },
    };

    const config = statusConfig[stepProgress.status as keyof typeof statusConfig];
    if (!config) return null;

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  if (selectedStep) {
    return (
      <StepDetail
        step={selectedStep}
        progress={progress[selectedStep.id]}
        onBack={() => {
          setSelectedStep(null);
          loadStepsAndProgress();
          onProgressUpdate();
        }}
        onUpdate={loadStepsAndProgress}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          10 Steps to NORA Certification
        </h3>
        <p className="text-sm text-slate-600">
          Follow these steps to achieve operational resilience assurance for your organization
        </p>
      </div>

      {steps.map((step) => (
        <button
          key={step.id}
          onClick={() => setSelectedStep(step)}
          className="w-full bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all text-left group"
        >
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 mt-1">
              {getStatusIcon(step.id)}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-sm font-medium text-blue-600">
                      Step {step.step_number}
                    </span>
                    {getStatusBadge(step.id)}
                  </div>
                  <h4 className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {step.title}
                  </h4>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors flex-shrink-0" />
              </div>

              {step.description && (
                <p className="text-sm text-slate-600 line-clamp-2 mb-3">
                  {step.description}
                </p>
              )}

              {progress[step.id] && progress[step.id].completion_percentage > 0 && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-slate-100 rounded-full h-2">
                    <div
                      className="bg-blue-600 rounded-full h-2 transition-all"
                      style={{ width: `${progress[step.id].completion_percentage}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {progress[step.id].completion_percentage}%
                  </span>
                </div>
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
