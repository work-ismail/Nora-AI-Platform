import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Search, Tag, Filter, Edit2, Trash2, Eye, Upload, File, FileText as FileTextIcon, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import KnowledgeEditor from './KnowledgeEditor';

interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  is_public: boolean;
  created_by: string | null;
  created_at: string;
  industry_id: string | null;
  nora_step_id: string | null;
}

interface KnowledgeFile {
  id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  category: string;
  tags: string[];
  description: string | null;
  is_public: boolean;
  created_at: string;
  uploaded_by: string | null;
}

export default function KnowledgeBase() {
  const { userProfile } = useAuth();
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [files, setFiles] = useState<KnowledgeFile[]>([]);
  const [filteredArticles, setFilteredArticles] = useState<KnowledgeArticle[]>([]);
  const [filteredFiles, setFilteredFiles] = useState<KnowledgeFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticle | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [viewMode, setViewMode] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [viewType, setViewType] = useState<'articles' | 'files' | 'all'>('all');

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'guide', label: 'Guides' },
    { value: 'best_practice', label: 'Best Practices' },
    { value: 'example', label: 'Examples' },
    { value: 'faq', label: 'FAQs' },
    { value: 'regulation', label: 'Regulations' },
  ];

  useEffect(() => {
    loadArticles();
    loadFiles();
  }, [userProfile]);

  useEffect(() => {
    filterArticles();
    filterFiles();
  }, [articles, files, searchQuery, categoryFilter]);

  const loadArticles = async () => {
    setLoading(true);

    const { data: orgData } = await supabase
      .from('organizations')
      .select('industry_id')
      .eq('id', userProfile?.organization_id)
      .maybeSingle();

    const { data, error } = await supabase
      .from('knowledge_base')
      .select('*')
      .or(`is_public.eq.true,created_by.eq.${userProfile?.id}`)
      .or(`industry_id.eq.${orgData?.industry_id},industry_id.is.null`)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading knowledge base:', error);
    } else {
      setArticles(data || []);
    }
    setLoading(false);
  };

  const loadFiles = async () => {
    const { data: orgData } = await supabase
      .from('organizations')
      .select('industry_id')
      .eq('id', userProfile?.organization_id)
      .maybeSingle();

    const { data, error } = await supabase
      .from('knowledge_files')
      .select('*')
      .eq('organization_id', userProfile?.organization_id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading files:', error);
    } else {
      setFiles(data || []);
    }
  };

  const filterArticles = () => {
    let filtered = [...articles];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.title.toLowerCase().includes(query) ||
          a.content.toLowerCase().includes(query) ||
          a.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter((a) => a.category === categoryFilter);
    }

    setFilteredArticles(filtered);
  };

  const filterFiles = () => {
    let filtered = [...files];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (f) =>
          f.file_name.toLowerCase().includes(query) ||
          f.description?.toLowerCase().includes(query) ||
          f.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter((f) => f.category === categoryFilter);
    }

    setFilteredFiles(filtered);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this article?')) return;

    const { error } = await supabase
      .from('knowledge_base')
      .delete()
      .eq('id', id)
      .eq('created_by', userProfile?.id);

    if (error) {
      console.error('Error deleting article:', error);
      alert('You can only delete your own articles');
    } else {
      loadArticles();
    }
  };

  const handleView = (article: KnowledgeArticle) => {
    setSelectedArticle(article);
    setViewMode(true);
  };

  const handleFileUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploading(true);

    try {
      const formData = new FormData(event.currentTarget);
      const file = formData.get('file') as File;
      const category = formData.get('category') as string;
      const description = formData.get('description') as string;
      const tags = (formData.get('tags') as string).split(',').map(t => t.trim()).filter(Boolean);
      const isPublic = formData.get('is_public') === 'on';

      if (!file) {
        alert('Please select a file');
        setUploading(false);
        return;
      }

      const { data: orgData } = await supabase
        .from('organizations')
        .select('industry_id')
        .eq('id', userProfile?.organization_id)
        .maybeSingle();

      const fileExt = file.name.split('.').pop();
      const fileName = `${userProfile?.organization_id}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('knowledge-files')
        .upload(fileName, file);

      if (uploadError) {
        console.error('Upload error:', uploadError);
        alert('Failed to upload file');
        setUploading(false);
        return;
      }

      const { data: fileRecord, error: insertError } = await supabase
        .from('knowledge_files')
        .insert({
          organization_id: userProfile?.organization_id,
          industry_id: orgData?.industry_id,
          file_name: file.name,
          file_type: file.type,
          file_size: file.size,
          storage_path: fileName,
          category,
          tags,
          description: description || null,
          uploaded_by: userProfile?.id,
          is_public: isPublic,
        })
        .select()
        .single();

      if (insertError) {
        console.error('Insert error:', insertError);
        alert('Failed to save file metadata');
        setUploading(false);
        return;
      }

      if (file.type.includes('text') || file.type.includes('markdown') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
        try {
          let text = await file.text();

          // Clean up markdown formatting for better embedding quality
          if (file.type.includes('markdown') || file.name.endsWith('.md')) {
            // Remove markdown formatting characters while preserving content
            text = text
              .replace(/^#{1,6}\s+/gm, '') // Remove headers
              .replace(/\*\*(.+?)\*\*/g, '$1') // Remove bold
              .replace(/\*(.+?)\*/g, '$1') // Remove italic
              .replace(/\[(.+?)\]\(.+?\)/g, '$1') // Remove links, keep text
              .replace(/`{3}[\s\S]*?`{3}/g, '') // Remove code blocks
              .replace(/`(.+?)`/g, '$1') // Remove inline code formatting
              .replace(/^\s*[-*+]\s+/gm, '') // Remove list markers
              .replace(/^\s*\d+\.\s+/gm, '') // Remove numbered list markers
              .replace(/\n{3,}/g, '\n\n') // Normalize multiple newlines
              .trim();
          }

          // Only process if there's meaningful content
          if (text.length > 50) {
            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-embeddings`;

            const response = await fetch(apiUrl, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                file_id: fileRecord.id,
                text_content: text
              }),
            });

            if (!response.ok) {
              const errorData = await response.json();
              console.error('Embedding error:', errorData);
            }
          }
        } catch (error) {
          console.error('Text extraction error:', error);
        }
      }

      setShowUploadModal(false);
      loadFiles();
      alert('File uploaded successfully!');
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('An error occurred while uploading the file');
    } finally {
      setUploading(false);
    }
  };

  const handleFileDelete = async (file: KnowledgeFile) => {
    if (!confirm('Are you sure you want to delete this file?')) return;

    const { error: storageError } = await supabase.storage
      .from('knowledge-files')
      .remove([file.storage_path]);

    if (storageError) {
      console.error('Error deleting file from storage:', storageError);
    }

    const { error: dbError } = await supabase
      .from('knowledge_files')
      .delete()
      .eq('id', file.id)
      .eq('uploaded_by', userProfile?.id);

    if (dbError) {
      console.error('Error deleting file record:', dbError);
      alert('You can only delete your own files');
    } else {
      loadFiles();
    }
  };

  const handleFileDownload = async (file: KnowledgeFile) => {
    const { data, error } = await supabase.storage
      .from('knowledge-files')
      .download(file.storage_path);

    if (error) {
      console.error('Error downloading file:', error);
      alert('Failed to download file');
      return;
    }

    const url = URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.file_name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (viewMode && selectedArticle) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => {
            setViewMode(false);
            setSelectedArticle(null);
          }}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors"
        >
          <BookOpen className="w-4 h-4" />
          Back to knowledge base
        </button>

        <div className="bg-white rounded-lg border border-slate-200 p-8">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium capitalize">
                {selectedArticle.category.replace('_', ' ')}
              </span>
              {!selectedArticle.is_public && (
                <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm font-medium">
                  Private
                </span>
              )}
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-4">{selectedArticle.title}</h2>
            {selectedArticle.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedArticle.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-600 rounded text-sm"
                  >
                    <Tag className="w-3 h-3" />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="prose prose-slate max-w-none">
            <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">
              {selectedArticle.content}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 text-sm text-slate-500">
            Published on {new Date(selectedArticle.created_at).toLocaleDateString()}
          </div>
        </div>
      </div>
    );
  }

  if (showEditor) {
    return (
      <KnowledgeEditor
        article={selectedArticle}
        onClose={() => {
          setShowEditor(false);
          setSelectedArticle(null);
          loadArticles();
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
          <h3 className="text-lg font-semibold text-slate-900">Knowledge Base</h3>
          <p className="text-sm text-slate-600 mt-1">
            Industry-specific guides, best practices, and resources
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Upload File
          </button>
          <button
            onClick={() => {
              setSelectedArticle(null);
              setShowEditor(true);
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Article
          </button>
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Upload File</h3>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFileUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  File
                </label>
                <input
                  type="file"
                  name="file"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  name="category"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="guide">Guide</option>
                  <option value="best_practice">Best Practice</option>
                  <option value="example">Example</option>
                  <option value="regulation">Regulation</option>
                  <option value="template">Template</option>
                  <option value="general">General</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  name="description"
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Brief description of the file..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  name="tags"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="nora, compliance, architecture"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="is_public"
                  id="is_public"
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="is_public" className="text-sm text-slate-700">
                  Make this file public
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => setViewType('all')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              viewType === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setViewType('articles')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              viewType === 'articles'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Articles
          </button>
          <button
            onClick={() => setViewType('files')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              viewType === 'files'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Files
          </button>
        </div>
        <div className="flex-1 relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {categories.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      {(viewType === 'all' || viewType === 'files') && filteredFiles.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Files</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFiles.map((file) => (
              <div
                key={file.id}
                className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-50 rounded">
                    <File className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-slate-900 truncate">{file.file_name}</h4>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatFileSize(file.file_size)} • {new Date(file.created_at).toLocaleDateString()}
                    </p>
                    {file.description && (
                      <p className="text-sm text-slate-600 mt-2 line-clamp-2">{file.description}</p>
                    )}
                    {file.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {file.tags.slice(0, 3).map((tag, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs"
                          >
                            <Tag className="w-3 h-3" />
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                  <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-medium capitalize">
                    {file.category.replace('_', ' ')}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleFileDownload(file)}
                      className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Download"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {file.uploaded_by === userProfile?.id && (
                      <button
                        onClick={() => handleFileDelete(file)}
                        className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(viewType === 'all' || viewType === 'articles') && filteredArticles.length === 0 && filteredFiles.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-lg">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">No content found</h3>
          <p className="text-slate-600 mb-4">
            {searchQuery || categoryFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Upload files or create articles to get started'}
          </p>
        </div>
      ) : (
        (viewType === 'all' || viewType === 'articles') && filteredArticles.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Articles</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredArticles.map((article) => (
            <div
              key={article.id}
              className="bg-white border border-slate-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
            >
              <div className="mb-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-medium capitalize">
                    {article.category.replace('_', ' ')}
                  </span>
                  {!article.is_public && (
                    <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-medium">
                      Private
                    </span>
                  )}
                </div>
                <h4 className="font-semibold text-slate-900 mb-2">{article.title}</h4>
                <p className="text-sm text-slate-600 line-clamp-2">{article.content}</p>
              </div>

              {article.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {article.tags.slice(0, 3).map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs"
                    >
                      <Tag className="w-3 h-3" />
                      {tag}
                    </span>
                  ))}
                  {article.tags.length > 3 && (
                    <span className="px-2 py-0.5 text-slate-500 text-xs">
                      +{article.tags.length - 3} more
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  {new Date(article.created_at).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleView(article)}
                    className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="View"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {article.created_by === userProfile?.id && (
                    <>
                      <button
                        onClick={() => {
                          setSelectedArticle(article);
                          setShowEditor(true);
                        }}
                        className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(article.id)}
                        className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            ))}
          </div>
        </div>
        )
      )}
    </div>
  );
}
