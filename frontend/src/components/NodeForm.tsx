import { useState, useEffect } from 'react';
import { WordNode, TypeItem } from '../types/graph';
import { createNode, getWordTypes, createWordType, deleteWordType } from '../services/api';

interface NodeFormProps {
  onNodeCreated: (node: WordNode) => void;
  ontologyId?: string;
}

function NodeForm({ onNodeCreated, ontologyId }: NodeFormProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [wordTypes, setWordTypes] = useState<TypeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showNewTypeInput, setShowNewTypeInput] = useState(false);
  const [showManageTypes, setShowManageTypes] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [addingType, setAddingType] = useState(false);
  const [deletingTypeId, setDeletingTypeId] = useState<string | null>(null);

  useEffect(() => {
    fetchWordTypes();
  }, []);

  const fetchWordTypes = async () => {
    try {
      const types = await getWordTypes();
      setWordTypes(types);
      if (types.length > 0 && !type) {
        setType(types[0].name);
      }
    } catch (err) {
      console.error('Error fetching word types:', err);
    }
  };

  const handleAddNewType = async () => {
    if (!newTypeName.trim()) {
      return;
    }

    try {
      setAddingType(true);
      const newType = await createWordType(newTypeName.trim());
      setWordTypes([...wordTypes, newType]);
      setType(newType.name);
      setNewTypeName('');
      setShowNewTypeInput(false);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { status?: number } };
        if (axiosError.response?.status === 409) {
          setError('هذا النوع موجود بالفعل');
        } else {
          setError('حدث خطأ أثناء إضافة النوع');
        }
      } else {
        setError('حدث خطأ أثناء إضافة النوع');
      }
      setTimeout(() => setError(''), 3000);
    } finally {
      setAddingType(false);
    }
  };

  const handleDeleteType = async (typeItem: TypeItem) => {
    try {
      setDeletingTypeId(typeItem.id);
      await deleteWordType(typeItem.id);
      const updatedTypes = wordTypes.filter(t => t.id !== typeItem.id);
      setWordTypes(updatedTypes);
      if (type === typeItem.name && updatedTypes.length > 0) {
        setType(updatedTypes[0].name);
      } else if (updatedTypes.length === 0) {
        setType('');
      }
      setSuccess('تم حذف النوع بنجاح');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string } } };
        setError(axiosError.response?.data?.error || 'حدث خطأ أثناء حذف النوع');
      } else {
        setError('حدث خطأ أثناء حذف النوع');
      }
      setTimeout(() => setError(''), 3000);
    } finally {
      setDeletingTypeId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('الرجاء إدخال الكلمة');
      return;
    }

    if (!type) {
      setError('الرجاء اختيار النوع');
      return;
    }

    try {
      setLoading(true);
      const node = await createNode(name.trim(), type, ontologyId);
      onNodeCreated(node);
      setName('');
      setSuccess('تمت إضافة الكلمة بنجاح');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { status?: number } };
        if (axiosError.response?.status === 409) {
          setError('هذه الكلمة موجودة بالفعل');
        } else {
          setError('حدث خطأ أثناء إضافة الكلمة');
        }
      } else {
        setError('حدث خطأ أثناء إضافة الكلمة');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="text-xl font-bold text-golden-400 font-arabic mb-6">
        إضافة كلمة جديدة
      </h3>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Word Input */}
        <div>
          <label className="block text-midnight-200 font-arabic mb-2">
            الكلمة
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="أدخل الكلمة هنا..."
            className="w-full px-4 py-3 bg-midnight-700/50 border border-midnight-600 rounded-xl text-white font-arabic placeholder-midnight-400 focus:outline-none focus:border-golden-500 focus:ring-1 focus:ring-golden-500/50 transition-colors"
            dir="rtl"
          />
        </div>

        {/* Type Select */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-midnight-200 font-arabic">
              النوع
            </label>
            <button
              type="button"
              onClick={() => setShowManageTypes(!showManageTypes)}
              className="text-xs text-golden-400 hover:text-golden-300 font-arabic transition-colors"
            >
              {showManageTypes ? 'إغلاق الإدارة' : 'إدارة الأنواع'}
            </button>
          </div>
          
          {showManageTypes ? (
            <div className="space-y-3 p-4 bg-midnight-700/30 rounded-xl border border-midnight-600/50">
              <div className="max-h-48 overflow-y-auto space-y-2">
                {wordTypes.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between p-2 bg-midnight-800/50 rounded-lg"
                  >
                    <span className="text-white font-arabic">{t.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteType(t)}
                      disabled={deletingTypeId === t.id}
                      className="p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors disabled:opacity-50"
                      title="حذف النوع"
                    >
                      {deletingTypeId === t.id ? (
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      )}
                    </button>
                  </div>
                ))}
              </div>
              
              {/* Add new type in manage mode */}
              <div className="flex gap-2 pt-2 border-t border-midnight-600/50">
                <input
                  type="text"
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  placeholder="نوع جديد..."
                  className="flex-1 px-3 py-2 bg-midnight-700/50 border border-midnight-600 rounded-lg text-white font-arabic placeholder-midnight-400 focus:outline-none focus:border-golden-500 text-sm"
                  dir="rtl"
                />
                <button
                  type="button"
                  onClick={handleAddNewType}
                  disabled={addingType || !newTypeName.trim()}
                  className="px-3 py-2 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-emerald-400 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                >
                  {addingType ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          ) : !showNewTypeInput ? (
            <div className="flex gap-2">
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="flex-1 px-4 py-3 bg-midnight-700/50 border border-midnight-600 rounded-xl text-white font-arabic focus:outline-none focus:border-golden-500 focus:ring-1 focus:ring-golden-500/50 transition-colors cursor-pointer"
                dir="rtl"
              >
                {wordTypes.length === 0 && (
                  <option value="" className="bg-midnight-800">جاري التحميل...</option>
                )}
                {wordTypes.map((t) => (
                  <option key={t.id} value={t.name} className="bg-midnight-800">
                    {t.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewTypeInput(true)}
                className="px-4 py-3 bg-midnight-700/50 border border-midnight-600 rounded-xl text-golden-400 hover:bg-midnight-600/50 hover:border-golden-500 transition-colors"
                title="إضافة نوع جديد"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  placeholder="أدخل نوع جديد..."
                  className="flex-1 px-4 py-3 bg-midnight-700/50 border border-midnight-600 rounded-xl text-white font-arabic placeholder-midnight-400 focus:outline-none focus:border-golden-500 focus:ring-1 focus:ring-golden-500/50 transition-colors"
                  dir="rtl"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleAddNewType}
                  disabled={addingType || !newTypeName.trim()}
                  className="px-4 py-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-400 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                >
                  {addingType ? (
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewTypeInput(false);
                    setNewTypeName('');
                  }}
                  className="px-4 py-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400 hover:bg-red-500/30 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400 font-arabic text-sm animate-fadeIn">
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-400 font-arabic text-sm animate-fadeIn">
            {success}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-gradient-to-r from-golden-500 to-golden-600 hover:from-golden-400 hover:to-golden-500 text-midnight-900 font-bold font-arabic rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-golden-500/20"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              جاري الإضافة...
            </span>
          ) : (
            'إضافة الكلمة'
          )}
        </button>
      </form>
    </div>
  );
}

export default NodeForm;
