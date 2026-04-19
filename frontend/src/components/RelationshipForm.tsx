import { useState, useEffect } from 'react';
import { WordNode, Relationship, TypeItem } from '../types/graph';
import { createRelationship, getRelationshipTypesFromDB, createRelationshipType, deleteRelationshipType } from '../services/api';

interface RelationshipFormProps {
  nodes: WordNode[];
  onRelationshipCreated: (relationship: Relationship) => void;
}

function RelationshipForm({ nodes, onRelationshipCreated }: RelationshipFormProps) {
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [type, setType] = useState('');
  const [relationshipTypes, setRelationshipTypes] = useState<TypeItem[]>([]);
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showNewTypeInput, setShowNewTypeInput] = useState(false);
  const [showManageTypes, setShowManageTypes] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [addingType, setAddingType] = useState(false);
  const [deletingTypeId, setDeletingTypeId] = useState<string | null>(null);

  useEffect(() => {
    fetchRelationshipTypes();
  }, []);

  const fetchRelationshipTypes = async () => {
    try {
      const types = await getRelationshipTypesFromDB();
      setRelationshipTypes(types);
      if (types.length > 0 && !type) {
        setType(types[0].name);
      }
    } catch (err) {
      console.error('Error fetching relationship types:', err);
    }
  };

  const handleAddNewType = async () => {
    if (!newTypeName.trim()) {
      return;
    }

    try {
      setAddingType(true);
      const newType = await createRelationshipType(newTypeName.trim());
      setRelationshipTypes([...relationshipTypes, newType]);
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
      await deleteRelationshipType(typeItem.id);
      const updatedTypes = relationshipTypes.filter(t => t.id !== typeItem.id);
      setRelationshipTypes(updatedTypes);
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

    if (!fromId || !toId || !type) {
      setError('الرجاء ملء جميع الحقول المطلوبة');
      return;
    }

    if (fromId === toId) {
      setError('لا يمكن إنشاء علاقة بين الكلمة ونفسها');
      return;
    }

    try {
      setLoading(true);
      const relationship = await createRelationship(fromId, toId, type, explanation.trim());
      onRelationshipCreated(relationship);
      setFromId('');
      setToId('');
      setExplanation('');
      setSuccess('تمت إضافة العلاقة بنجاح');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error creating relationship:', err);
      setError('حدث خطأ أثناء إضافة العلاقة');
    } finally {
      setLoading(false);
    }
  };

  if (nodes.length < 2) {
    return (
      <div className="text-center py-8">
        <svg className="w-16 h-16 text-midnight-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h3 className="text-xl font-bold text-golden-400 font-arabic mb-2">
          إضافة علاقة جديدة
        </h3>
        <p className="text-midnight-400 font-arabic">
          يجب إضافة كلمتين على الأقل لإنشاء علاقة بينهما
        </p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xl font-bold text-golden-400 font-arabic mb-6">
        إضافة علاقة جديدة
      </h3>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* From Node */}
        <div>
          <label className="block text-midnight-200 font-arabic mb-2">
            من (الكلمة الأولى)
          </label>
          <select
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="w-full px-4 py-3 bg-midnight-700/50 border border-midnight-600 rounded-xl text-white font-arabic focus:outline-none focus:border-golden-500 focus:ring-1 focus:ring-golden-500/50 transition-colors cursor-pointer"
            dir="rtl"
          >
            <option value="" className="bg-midnight-800">اختر كلمة...</option>
            {nodes.map((node) => (
              <option key={node.id} value={node.id} className="bg-midnight-800">
                {node.name} ({node.type})
              </option>
            ))}
          </select>
        </div>

        {/* Relationship Type */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-midnight-200 font-arabic">
              نوع العلاقة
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
                {relationshipTypes.map((rt) => (
                  <div
                    key={rt.id}
                    className="flex items-center justify-between p-2 bg-midnight-800/50 rounded-lg"
                  >
                    <span className="text-white font-arabic">{rt.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteType(rt)}
                      disabled={deletingTypeId === rt.id}
                      className="p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors disabled:opacity-50"
                      title="حذف النوع"
                    >
                      {deletingTypeId === rt.id ? (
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
                  placeholder="نوع علاقة جديد..."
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
                {relationshipTypes.length === 0 && (
                  <option value="" className="bg-midnight-800">جاري التحميل...</option>
                )}
                {relationshipTypes.map((rt) => (
                  <option key={rt.id} value={rt.name} className="bg-midnight-800">
                    {rt.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewTypeInput(true)}
                className="px-4 py-3 bg-midnight-700/50 border border-midnight-600 rounded-xl text-golden-400 hover:bg-midnight-600/50 hover:border-golden-500 transition-colors"
                title="إضافة نوع علاقة جديد"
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
                  placeholder="أدخل نوع علاقة جديد..."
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

        {/* To Node */}
        <div>
          <label className="block text-midnight-200 font-arabic mb-2">
            إلى (الكلمة الثانية)
          </label>
          <select
            value={toId}
            onChange={(e) => setToId(e.target.value)}
            className="w-full px-4 py-3 bg-midnight-700/50 border border-midnight-600 rounded-xl text-white font-arabic focus:outline-none focus:border-golden-500 focus:ring-1 focus:ring-golden-500/50 transition-colors cursor-pointer"
            dir="rtl"
          >
            <option value="" className="bg-midnight-800">اختر كلمة...</option>
            {nodes.map((node) => (
              <option key={node.id} value={node.id} className="bg-midnight-800">
                {node.name} ({node.type})
              </option>
            ))}
          </select>
        </div>

        {/* Explanation */}
        <div>
          <label className="block text-midnight-200 font-arabic mb-2">
            التوضيح (اختياري)
          </label>
          <textarea
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="أضف توضيحًا للعلاقة..."
            rows={3}
            className="w-full px-4 py-3 bg-midnight-700/50 border border-midnight-600 rounded-xl text-white font-arabic placeholder-midnight-400 focus:outline-none focus:border-golden-500 focus:ring-1 focus:ring-golden-500/50 transition-colors resize-none"
            dir="rtl"
          />
        </div>

        {/* Preview */}
        {fromId && type && toId && (
          <div className="p-4 bg-midnight-700/30 rounded-xl border border-midnight-600/50">
            <p className="text-midnight-300 font-arabic text-sm mb-2">معاينة العلاقة:</p>
            <p className="text-white font-arabic flex items-center gap-2 justify-center">
              <span className="text-emerald-400">{nodes.find(n => n.id === fromId)?.name}</span>
              <span className="px-2 py-1 text-xs rounded-full bg-golden-500/20 text-golden-400">
                {type}
              </span>
              <span className="text-emerald-400">{nodes.find(n => n.id === toId)?.name}</span>
            </p>
          </div>
        )}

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
            'إضافة العلاقة'
          )}
        </button>
      </form>
    </div>
  );
}

export default RelationshipForm;
