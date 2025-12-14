import React, { useState } from 'react';
import { Shield, FileText } from 'lucide-react';
import NORAStepsNavigator from './NORAStepsNavigator';
import ArtifactManager from './ArtifactManager';

interface NORAAssessmentProps {
  onProgressUpdate: () => void;
}

export default function NORAAssessment({ onProgressUpdate }: NORAAssessmentProps) {
  const [activeTab, setActiveTab] = useState<'steps' | 'artifacts'>('steps');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">NORA Assessment</h2>
        <p className="text-slate-600 mt-1">Complete the 10-step NORA certification process</p>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="border-b border-slate-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('steps')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors border-b-2 ${
                activeTab === 'steps'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shield className="w-5 h-5" />
              NORA Steps
            </button>
            <button
              onClick={() => setActiveTab('artifacts')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors border-b-2 ${
                activeTab === 'artifacts'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-5 h-5" />
              Artifacts
            </button>
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'steps' && <NORAStepsNavigator onProgressUpdate={onProgressUpdate} />}
          {activeTab === 'artifacts' && <ArtifactManager />}
        </div>
      </div>
    </div>
  );
}
