import React, { useState, useEffect } from 'react';
import { FileText, Plus, Search, Filter, Edit2, Trash2, Download } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import ArtifactEditor from './ArtifactEditor';

interface Artifact {
  id: string;
  title: string;
  artifact_type: string;
  content: string | null;
  status: string;
  created_at: string;
  nora_step_id: string | null;
}

export default function ArtifactManager() {
  const { userProfile } = useAuth();
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [filteredArtifacts, setFilteredArtifacts] = useState<Artifact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedArtifact, setSelectedArtifact] = useState<Artifact | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    loadArtifacts();
  }, [userProfile]);

  useEffect(() => {
    filterArtifacts();
  }, [artifacts, searchQuery, statusFilter]);

  const loadArtifacts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('artifacts')
      .select('*')
      .eq('organization_id', userProfile?.organization_id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading artifacts:', error);
    } else {
      setArtifacts(data || []);
    }
    setLoading(false);
  };

  const filterArtifacts = () => {
    let filtered = [...artifacts];

    if (searchQuery) {
      filtered = filtered.filter(
        (a) =>
          a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.artifact_type.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((a) => a.status === statusFilter);
    }

    setFilteredArtifacts(filtered);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this artifact?')) return;

    const { error } = await supabase
      .from('artifacts')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting artifact:', error);
    } else {
      loadArtifacts();
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'Draft' },
      in_review: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'In Review' },
      approved: { bg: 'bg-green-100', text: 'text-green-700', label: 'Approved' },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  if (showEditor) {
    return (
      <ArtifactEditor
        artifact={selectedArtifact}
        onClose={() => {
          setShowEditor(false);
          setSelectedArtifact(null);
          loadArtifacts();
        }}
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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Artifact Repository</h3>
          <p className="text-sm text-slate-600 mt-1">
            Manage policies, procedures, and documents for NORA certification
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedArtifact(null);
            setShowEditor(true);
          }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Artifact
        </button>
      </div>

      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search artifacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Status</option>
          <option value="draft">Draft</option>
          <option value="in_review">In Review</option>
          <option value="approved">Approved</option>
        </select>
      </div>

      {filteredArtifacts.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-lg">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">No artifacts found</h3>
          <p className="text-slate-600 mb-4">
            {searchQuery || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Create your first artifact to get started'}
          </p>
          {!searchQuery && statusFilter === 'all' && (
            <button
              onClick={() => {
                setSelectedArtifact(null);
                setShowEditor(true);
              }}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Artifact
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredArtifacts.map((artifact) => (
            <div
              key={artifact.id}
              className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    <h4 className="font-semibold text-slate-900">{artifact.title}</h4>
                    {getStatusBadge(artifact.status)}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-600">
                    <span className="capitalize">{artifact.artifact_type.replace('_', ' ')}</span>
                    <span>
                      {new Date(artifact.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedArtifact(artifact);
                      setShowEditor(true);
                    }}
                    className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(artifact.id)}
                    className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
