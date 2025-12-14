import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Tag, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  is_public: boolean;
  industry_id: string | null;
  nora_step_id: string | null;
}

interface Industry {
  id: string;
  name: string;
}

interface NORAStep {
  id: string;
  step_number: number;
  title: string;
}

interface KnowledgeEditorProps {
  article: KnowledgeArticle | null;
  onClose: () => void;
}

export default function KnowledgeEditor({ article, onClose }: KnowledgeEditorProps) {
  const { userProfile } = useAuth();
  const [title, setTitle] = useState(article?.title || '');
  const [content, setContent] = useState(article?.content || '');
  const [category, setCategory] = useState(article?.category || 'guide');
  const [tags, setTags] = useState<string[]>(article?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [isPublic, setIsPublic] = useState(article?.is_public ?? true);
  const [industryId, setIndustryId] = useState(article?.industry_id || '');
  const [noraStepId, setNoraStepId] = useState(article?.nora_step_id || '');
  const [saving, setSaving] = useState(false);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [steps, setSteps] = useState<NORAStep[]>([]);

  const categories = [
    { value: 'guide', label: 'Guide' },
    { value: 'best_practice', label: 'Best Practice' },
    { value: 'example', label: 'Example' },
    { value: 'faq', label: 'FAQ' },
    { value: 'regulation', label: 'Regulation' },
  ];

  useEffect(() => {
    loadIndustries();
    loadSteps();
  }, []);

  const loadIndustries = async () => {
    const { data, error } = await supabase
      .from('industries')
      .select('id, name')
      .order('name');

    if (!error && data) {
      setIndustries(data);
    }
  };

  const loadSteps = async () => {
    const { data, error } = await supabase
      .from('nora_steps')
      .select('id, step_number, title')
      .order('order_index');

    if (!error && data) {
      setSteps(data);
    }
  };

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSave = async () => {
    if (!title || !content) {
      alert('Please provide a title and content');
      return;
    }

    setSaving(true);

    try {
      const articleData = {
        title,
        content,
        category,
        tags,
        is_public: isPublic,
        industry_id: industryId || null,
        nora_step_id: noraStepId || null,
        created_by: userProfile?.id,
      };

      if (article) {
        const { error } = await supabase
          .from('knowledge_base')
          .update({
            ...articleData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', article.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('knowledge_base')
          .insert(articleData);

        if (error) throw error;
      }

      onClose();
    } catch (error) {
      console.error('Error saving article:', error);
      alert('Failed to save article');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <button
        onClick={onClose}
        className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to knowledge base
      </button>

      <div>
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          {article ? 'Edit Article' : 'Create New Article'}
        </h3>
        <p className="text-sm text-slate-600">
          Share knowledge and best practices with your organization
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
            placeholder="e.g., Best Practices for Incident Response"
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Visibility
            </label>
            <select
              value={isPublic ? 'public' : 'private'}
              onChange={(e) => setIsPublic(e.target.value === 'public')}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="public">Public (All users can view)</option>
              <option value="private">Private (Only you can view)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Industry (Optional)
            </label>
            <select
              value={industryId}
              onChange={(e) => setIndustryId(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Industries</option>
              {industries.map((industry) => (
                <option key={industry.id} value={industry.id}>
                  {industry.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Related NORA Step (Optional)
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
            Tags
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Add a tag..."
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={handleAddTag}
              className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Add
            </button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                >
                  <Tag className="w-3 h-3" />
                  {tag}
                  <button
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-1 hover:text-blue-900"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Content
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={16}
            placeholder="Write your article content here..."
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Article'}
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
