import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOntology } from '../contexts/OntologyContext';
import { Ontology, OntologyStats } from '../types/graph';
import { createOntology, updateOntology, deleteOntology, getOntologyStats } from '../services/api';

const PRESET_COLORS = [
  '#D4AF37', // Gold
  '#10B981', // Emerald
  '#3B82F6', // Blue
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#06B6D4', // Cyan
  '#84CC16', // Lime
  '#F97316', // Orange
];

interface OntologyFormData {
  name: string;
  description: string;
  color: string;
}

export default function OntologiesPage() {
  const navigate = useNavigate();
  const { ontologies, refreshOntologies, setSelectedOntology } = useOntology();
  const [stats, setStats] = useState<Record<string, OntologyStats>>({});
  const [showForm, setShowForm] = useState(false);
  const [editingOntology, setEditingOntology] = useState<Ontology | null>(null);
  const [formData, setFormData] = useState<OntologyFormData>({
    name: '',
    description: '',
    color: PRESET_COLORS[0]
  });
  const [loading, setLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Fetch stats for all ontologies
  useEffect(() => {
    const fetchStats = async () => {
      const newStats: Record<string, OntologyStats> = {};
      for (const ontology of ontologies) {
        try {
          const stat = await getOntologyStats(ontology.id);
          newStats[ontology.id] = stat;
        } catch {
          newStats[ontology.id] = { nodeCount: 0, relCount: 0 };
        }
      }
      setStats(newStats);
    };
    
    if (ontologies.length > 0) {
      fetchStats();
    }
  }, [ontologies]);

  const handleOpenForm = (ontology?: Ontology) => {
    if (ontology) {
      setEditingOntology(ontology);
      setFormData({
        name: ontology.name,
        description: ontology.description,
        color: ontology.color
      });
    } else {
      setEditingOntology(null);
      setFormData({
        name: '',
        description: '',
        color: PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]
      });
    }
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingOntology(null);
    setFormData({ name: '', description: '', color: PRESET_COLORS[0] });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setLoading(true);
    try {
      if (editingOntology) {
        await updateOntology(editingOntology.id, formData.name, formData.description, formData.color);
      } else {
        await createOntology(formData.name, formData.description, formData.color);
      }
      await refreshOntologies();
      handleCloseForm();
    } catch (error) {
      console.error('Error saving ontology:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setLoading(true);
    try {
      await deleteOntology(id);
      await refreshOntologies();
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Error deleting ontology:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAndNavigate = (ontology: Ontology) => {
    setSelectedOntology(ontology);
    navigate('/');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-golden-400 font-arabic mb-2">
            إدارة الأنطولوجيات
          </h1>
          <p className="text-midnight-300 font-arabic">
            أنشئ وأدر مجموعات البيانات المختلفة لشبكة المعرفة
          </p>
        </div>
        <button
          onClick={() => handleOpenForm()}
          className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-golden-500 to-golden-600 text-midnight-900 rounded-xl font-arabic font-bold hover:from-golden-400 hover:to-golden-500 transition-all duration-300 shadow-lg shadow-golden-500/30"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          أنطولوجيا جديدة
        </button>
      </div>

      {/* Ontologies Grid */}
      {ontologies.length === 0 ? (
        <div className="bg-midnight-800/40 backdrop-blur-sm rounded-2xl p-12 border border-midnight-600/50 text-center">
          <div className="w-20 h-20 rounded-full bg-midnight-700/50 flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-midnight-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-xl text-midnight-300 font-arabic mb-2">لا توجد أنطولوجيات بعد</h3>
          <p className="text-midnight-500 font-arabic mb-6">
            أنشئ أنطولوجيا جديدة لتنظيم بياناتك
          </p>
          <button
            onClick={() => handleOpenForm()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-golden-500/20 text-golden-400 rounded-xl font-arabic hover:bg-golden-500/30 transition-colors border border-golden-500/30"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            إنشاء أول أنطولوجيا
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ontologies.map(ontology => (
            <div
              key={ontology.id}
              className="group bg-midnight-800/40 backdrop-blur-sm rounded-2xl border border-midnight-600/50 overflow-hidden hover:border-golden-500/30 transition-all duration-300"
            >
              {/* Color bar */}
              <div 
                className="h-2"
                style={{ backgroundColor: ontology.color }}
              />
              
              <div className="p-5">
                {/* Title and actions */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: ontology.color }}
                    />
                    <h3 className="text-lg font-bold text-white font-arabic">{ontology.name}</h3>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleOpenForm(ontology)}
                      className="p-2 text-midnight-400 hover:text-golden-400 hover:bg-midnight-700/50 rounded-lg transition-colors"
                      title="تعديل"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(ontology.id)}
                      className="p-2 text-midnight-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="حذف"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Description */}
                {ontology.description && (
                  <p className="text-midnight-400 font-arabic text-sm mb-4 line-clamp-2">
                    {ontology.description}
                  </p>
                )}

                {/* Stats */}
                <div className="flex items-center gap-4 text-sm font-arabic mb-4">
                  <span className="text-midnight-400">
                    الكلمات: <span className="text-golden-400">{stats[ontology.id]?.nodeCount || 0}</span>
                  </span>
                  <span className="text-midnight-400">
                    العلاقات: <span className="text-golden-400">{stats[ontology.id]?.relCount || 0}</span>
                  </span>
                </div>

                {/* Open button */}
                <button
                  onClick={() => handleSelectAndNavigate(ontology)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-midnight-700/50 text-golden-400 rounded-xl font-arabic hover:bg-golden-500/20 transition-colors border border-midnight-600/50 hover:border-golden-500/30"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  عرض الشبكة
                </button>
              </div>

              {/* Delete confirmation */}
              {deleteConfirm === ontology.id && (
                <div className="absolute inset-0 bg-midnight-900/90 backdrop-blur-sm flex items-center justify-center p-4 z-10">
                  <div className="bg-midnight-800 rounded-xl p-6 border border-red-500/30 max-w-sm w-full">
                    <h4 className="text-lg font-bold text-white font-arabic mb-2 text-center">
                      تأكيد الحذف
                    </h4>
                    <p className="text-midnight-300 font-arabic text-sm text-center mb-4">
                      هل أنت متأكد من حذف "{ontology.name}"؟ سيتم حذف جميع الكلمات والعلاقات المرتبطة.
                    </p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="flex-1 px-4 py-2 bg-midnight-700/50 text-midnight-300 rounded-lg font-arabic hover:bg-midnight-600/50 transition-colors"
                        disabled={loading}
                      >
                        إلغاء
                      </button>
                      <button
                        onClick={() => handleDelete(ontology.id)}
                        className="flex-1 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg font-arabic hover:bg-red-500/30 transition-colors border border-red-500/30"
                        disabled={loading}
                      >
                        {loading ? 'جاري الحذف...' : 'حذف'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-midnight-900/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-midnight-800 rounded-2xl p-6 border border-midnight-600/50 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-golden-400 font-arabic">
                {editingOntology ? 'تعديل الأنطولوجيا' : 'أنطولوجيا جديدة'}
              </h3>
              <button
                onClick={handleCloseForm}
                className="p-2 text-midnight-400 hover:text-white hover:bg-midnight-700/50 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name */}
              <div>
                <label className="block text-midnight-300 font-arabic text-sm mb-2">
                  اسم الأنطولوجيا <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-midnight-700/50 border border-midnight-600/50 rounded-xl text-white font-arabic placeholder-midnight-500 focus:outline-none focus:border-golden-500/50 transition-colors text-right"
                  placeholder="مثال: أنطولوجيا الطاقة"
                  required
                  dir="rtl"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-midnight-300 font-arabic text-sm mb-2">
                  الوصف
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-midnight-700/50 border border-midnight-600/50 rounded-xl text-white font-arabic placeholder-midnight-500 focus:outline-none focus:border-golden-500/50 transition-colors text-right resize-none"
                  placeholder="وصف مختصر للأنطولوجيا..."
                  rows={3}
                  dir="rtl"
                />
              </div>

              {/* Color */}
              <div>
                <label className="block text-midnight-300 font-arabic text-sm mb-3">
                  اللون
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setFormData({ ...formData, color })}
                      className={`w-8 h-8 rounded-lg transition-all duration-200 ${
                        formData.color === color 
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-midnight-800 scale-110' 
                          : 'hover:scale-110'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="flex-1 px-4 py-3 bg-midnight-700/50 text-midnight-300 rounded-xl font-arabic hover:bg-midnight-600/50 transition-colors"
                  disabled={loading}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-golden-500 to-golden-600 text-midnight-900 rounded-xl font-arabic font-bold hover:from-golden-400 hover:to-golden-500 transition-all duration-300 disabled:opacity-50"
                  disabled={loading || !formData.name.trim()}
                >
                  {loading ? 'جاري الحفظ...' : editingOntology ? 'حفظ التعديلات' : 'إنشاء'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

