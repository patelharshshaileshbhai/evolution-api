import React, { useEffect, useState } from 'react';
import type { Template } from '../types';
import { Plus, Trash2, FileText, Send } from 'lucide-react';
import { templateService } from '../services/api';
import { useConfig } from '../context/ConfigContext';
import toast from 'react-hot-toast';

interface TemplateManagerProps {
  onSelect: (template: Template) => void;
}

export const TemplateManager: React.FC<TemplateManagerProps> = ({ onSelect }) => {
  const { instanceName } = useConfig();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState('UTILITY');
  const [language, setLanguage] = useState('en_US');
  const [bodyText, setBodyText] = useState('');
  const [footerText, setFooterText] = useState('');
  const [headerType, setHeaderType] = useState('NONE'); // NONE, TEXT, IMAGE
  const [headerText, setHeaderText] = useState('');

  useEffect(() => {
    loadTemplates();
  }, [instanceName]);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const data = await templateService.findTemplates(instanceName);
      if (Array.isArray(data)) {
        setTemplates(data);
      }
    } catch (error) {
      console.error('Failed to load templates', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!name || !bodyText) {
      toast.error('Name and Body are required');
      return;
    }

    const components: any[] = [
      {
        type: 'BODY',
        text: bodyText
      }
    ];

    if (headerType === 'TEXT' && headerText) {
      components.unshift({
        type: 'HEADER',
        format: 'TEXT',
        text: headerText
      });
    }

    if (footerText) {
      components.push({
        type: 'FOOTER',
        text: footerText
      });
    }

    const payload: any = {
      name,
      category,
      language,
      components
    };

    try {
      await templateService.createTemplate(instanceName, payload);
      toast.success('Template created successfully');
      setShowForm(false);
      resetForm();
      loadTemplates();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.error || 'Failed to create template');
    }
  };

  const resetForm = () => {
    setName('');
    setCategory('UTILITY');
    setLanguage('en_US');
    setBodyText('');
    setFooterText('');
    setHeaderType('NONE');
    setHeaderText('');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this template?')) return;
    try {
      const template = templates.find((item) => item.id === id);
      if (!template) {
        toast.error('Template not found');
        return;
      }

      await templateService.deleteTemplate(instanceName, {
        name: template.name,
        templateId: template.templateId,
      });
      toast.success('Template deleted');
      loadTemplates();
    } catch (error) {
      toast.error('Failed to delete template');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-gray-900 overflow-hidden transition-colors">
      {/* Toolbar */}
      <div className="p-3 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm sticky top-0 z-10">
        <span className="text-gray-500 dark:text-gray-400 text-xs font-medium uppercase tracking-wider">Saved Templates</span>
        <button
          onClick={() => setShowForm(!showForm)}
          className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white dark:bg-emerald-600/20 dark:text-emerald-400 dark:hover:bg-emerald-600 dark:hover:text-white rounded-lg transition-all"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
        {showForm && (
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border border-emerald-500/30 shadow-lg animate-in fade-in slide-in-from-top-2 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">New Template</h3>

            {/* Main Config */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Name</label>
                <input
                  type="text"
                  placeholder="welcome_message"
                  value={name}
                  onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-2 text-sm outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-2 text-sm outline-none focus:border-emerald-500 transition-colors"
                >
                  <option value="en_US">English (US)</option>
                  <option value="pt_BR">Portuguese (BR)</option>
                  <option value="es_ES">Spanish (ES)</option>
                  <option value="id_ID">Indonesian</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-2 text-sm outline-none focus:border-emerald-500 transition-colors"
              >
                <option value="UTILITY">Utility</option>
                <option value="MARKETING">Marketing</option>
                <option value="AUTHENTICATION">Authentication</option>
              </select>
              <p className="text-[10px] text-gray-400 mt-1">Select the correct category to avoid rejection.</p>
            </div>

            {/* Components */}
            <div className="space-y-3 pt-2">
              {/* Header */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-gray-500 dark:text-gray-400">Header (Optional)</label>
                  <select
                    value={headerType}
                    onChange={(e) => setHeaderType(e.target.value)}
                    className="text-xs bg-transparent border-none outline-none text-emerald-500 font-medium cursor-pointer"
                  >
                    <option value="NONE">None</option>
                    <option value="TEXT">Text</option>
                  </select>
                </div>
                {headerType === 'TEXT' && (
                  <input
                    type="text"
                    placeholder="Header Text"
                    value={headerText}
                    onChange={(e) => setHeaderText(e.target.value)}
                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-2 text-sm outline-none focus:border-emerald-500 transition-colors font-bold"
                  />
                )}
              </div>

              {/* Body */}
              <div>
                <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Body</label>
                <textarea
                  placeholder="Hello {{1}}, welcome to our service!"
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-2 text-sm h-24 outline-none focus:border-emerald-500 resize-none transition-colors"
                />
                <p className="text-[10px] text-gray-400 mt-1">Use {'{{1}}'}, {'{{2}}'} for variables.</p>
              </div>

              {/* Footer */}
              <div>
                <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Footer (Optional)</label>
                <input
                  type="text"
                  placeholder="Powered by NexusChat"
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-2 text-sm outline-none focus:border-emerald-500 transition-colors text-gray-400"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setShowForm(false)}
                className="text-xs text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white px-3 py-1.5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 rounded-lg font-medium transition-colors shadow-sm"
              >
                Submit Template
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-4 text-gray-500 text-sm">Loading...</div>
        ) : templates.length === 0 && !showForm ? (
          <div className="text-center py-12 text-gray-400 dark:text-gray-500 flex flex-col items-center gap-2">
            <FileText className="w-10 h-10 opacity-20" />
            <span className="text-sm font-medium">No templates found</span>
            <p className="text-xs max-w-[200px]">Create a new template to start sending structured messages.</p>
          </div>
        ) : (
          templates.map((tpl) => {
            const headerComponent = tpl.components?.find((c: any) => c.type === 'HEADER');
            const bodyComponent = tpl.components?.find((c: any) => c.type === 'BODY');
            const footerComponent = tpl.components?.find((c: any) => c.type === 'FOOTER');

            return (
              <div key={tpl.id} className="bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700/50 rounded-xl p-4 group transition-all relative">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-gray-100 text-sm">{tpl.name}</h4>
                    <div className="flex gap-2 mt-1">
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded font-medium border border-emerald-200 dark:border-emerald-800">{tpl.category}</span>
                      <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-600 uppercase">{tpl.language}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-100 transition-opacity absolute top-3 right-3">
                    <button
                      onClick={() => onSelect(tpl)}
                      className="p-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-md transition-colors shadow-sm border border-emerald-100 dark:border-emerald-800/50 mr-1"
                      title="Send Template"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(tpl.id)}
                      className="p-1.5 text-red-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-2 bg-white dark:bg-gray-900/50 p-2 rounded border border-gray-100 dark:border-gray-800">
                  {headerComponent?.text && (
                    <p className="font-bold border-b border-gray-100 dark:border-gray-800 pb-1 mb-1">{headerComponent.text}</p>
                  )}
                  <p className="whitespace-pre-wrap leading-relaxed">{bodyComponent?.text || tpl.body || 'No content'}</p>
                  {footerComponent?.text && (
                    <p className="text-[10px] text-gray-400 pt-1 mt-1 border-t border-gray-100 dark:border-gray-800">
                      {footerComponent.text}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
