import React, { useState, useEffect } from 'react';
import { ClipboardList, TrendingUp, LogOut, BarChart3, Sparkles, Layers, Database } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import NORAAssessment from './NORAAssessment';
import NORABot from './NORABot';
import ComplianceReport from './ComplianceReport';
import NORATemplates from './NORATemplates';
import KnowledgeBase from './KnowledgeBase';

interface Organization {
  id: string;
  name: string;
  industry_id: string | null;
}

interface Progress {
  completed: number;
  in_progress: number;
  not_started: number;
  total: number;
  percentage: number;
}

export default function Dashboard() {
  const { userProfile, signOut } = useAuth();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [activeMenu, setActiveMenu] = useState<'assessment' | 'bot' | 'reports' | 'templates' | 'knowledge'>('assessment');

  useEffect(() => {
    if (userProfile?.organization_id) {
      loadOrganization();
      loadProgress();
    }
  }, [userProfile]);

  const loadOrganization = async () => {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', userProfile?.organization_id)
      .maybeSingle();

    if (error) {
      console.error('Error loading organization:', error);
      return;
    }

    setOrganization(data);
  };

  const loadProgress = async () => {
    const { data, error } = await supabase
      .from('organization_progress')
      .select('status')
      .eq('organization_id', userProfile?.organization_id);

    if (error) {
      console.error('Error loading progress:', error);
      return;
    }

    const completed = data?.filter(p => p.status === 'completed').length || 0;
    const inProgress = data?.filter(p => p.status === 'in_progress' || p.status === 'under_review').length || 0;
    const notStarted = data?.filter(p => p.status === 'not_started').length || 0;
    const total = data?.length || 10;
    const percentage = Math.round((completed / total) * 100);

    setProgress({
      completed,
      in_progress: inProgress,
      not_started: notStarted,
      total,
      percentage,
    });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const menuItems = [
    { id: 'assessment' as const, label: 'NORA Assessment', icon: ClipboardList },
    { id: 'bot' as const, label: 'NORA AI Bot', icon: Sparkles },
    { id: 'reports' as const, label: 'NORA Reports', icon: BarChart3 },
    { id: 'templates' as const, label: 'NORA Templates', icon: Layers },
    { id: 'knowledge' as const, label: 'Knowledge Base', icon: Database },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-col gap-2">
            <img
              src="/image copy.png"
              alt="Uxbert Labs"
              className="w-full h-auto object-contain rounded-md"
            />
            <div>
              <p className="text-base text-slate-700 font-bold text-center px-2">NORA AI Platform</p>
              {organization?.name && (
                <p className="text-xs text-slate-500 mt-1 px-2">{organization.name}</p>
              )}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4">
          <div className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveMenu(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="text-right flex-1">
              <p className="text-sm font-medium text-slate-900">{userProfile?.full_name}</p>
              <p className="text-xs text-slate-500 capitalize">{userProfile?.role}</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-8 py-6">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">NORA Certification Progress</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-600">Overall Progress</span>
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-3xl font-bold text-slate-900">{progress?.percentage || 0}%</p>
              <div className="mt-3 bg-slate-200 rounded-full h-2">
                <div
                  className="bg-blue-600 rounded-full h-2 transition-all"
                  style={{ width: `${progress?.percentage || 0}%` }}
                />
              </div>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-600">Completed</span>
                <div className="w-2 h-2 bg-green-500 rounded-full" />
              </div>
              <p className="text-3xl font-bold text-slate-900">{progress?.completed || 0}</p>
              <p className="text-sm text-slate-500 mt-1">out of {progress?.total || 10} steps</p>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-600">In Progress</span>
                <div className="w-2 h-2 bg-yellow-500 rounded-full" />
              </div>
              <p className="text-3xl font-bold text-slate-900">{progress?.in_progress || 0}</p>
              <p className="text-sm text-slate-500 mt-1">active steps</p>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-600">Not Started</span>
                <div className="w-2 h-2 bg-slate-300 rounded-full" />
              </div>
              <p className="text-3xl font-bold text-slate-900">{progress?.not_started || 0}</p>
              <p className="text-sm text-slate-500 mt-1">remaining steps</p>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-8">
          {activeMenu === 'assessment' && <NORAAssessment onProgressUpdate={loadProgress} />}
          {activeMenu === 'bot' && <NORABot />}
          {activeMenu === 'reports' && <ComplianceReport />}
          {activeMenu === 'templates' && <NORATemplates />}
          {activeMenu === 'knowledge' && <KnowledgeBase />}
        </main>
      </div>
    </div>
  );
}
