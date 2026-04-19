import { useState, useRef } from 'react';
import { uploadExcel, UploadResult } from '../services/api';

interface ExcelUploadProps {
  onUploadComplete: () => void;
  ontologyId?: string;
}

function ExcelUpload({ onUploadComplete, ontologyId }: ExcelUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<UploadResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file) return;

    // Validate file type
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    const isExcel = validTypes.includes(file.type) || 
                    file.name.endsWith('.xlsx') || 
                    file.name.endsWith('.xls');

    if (!isExcel) {
      setError('الرجاء رفع ملف Excel فقط (.xlsx أو .xls)');
      return;
    }

    setUploading(true);
    setError('');
    setResult(null);

    try {
      const response = await uploadExcel(file, ontologyId);
      setResult(response.result);
      onUploadComplete();
    } catch (err: unknown) {
      console.error('Upload error:', err);
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string } } };
        setError(axiosError.response?.data?.error || 'فشل في رفع الملف');
      } else {
        setError('فشل في رفع الملف');
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  };

  return (
    <div>
      <h3 className="text-xl font-bold text-golden-400 font-arabic mb-6">
        رفع ملف Excel
      </h3>

      {/* File Format Info */}
      <div className="mb-4 p-3 bg-midnight-700/30 rounded-xl border border-midnight-600/50">
        <p className="text-midnight-300 font-arabic text-sm mb-2">
          تنسيق الملف المطلوب:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-arabic">
            <thead>
              <tr className="text-golden-400">
                <th className="text-right px-2 py-1">العمود 1</th>
                <th className="text-right px-2 py-1">العمود 2</th>
                <th className="text-right px-2 py-1">العمود 3</th>
              </tr>
            </thead>
            <tbody className="text-midnight-300">
              <tr>
                <td className="px-2 py-1">الكائن الأول</td>
                <td className="px-2 py-1">نوع العلاقة</td>
                <td className="px-2 py-1">الكائن الثاني</td>
              </tr>
              <tr className="text-midnight-500 text-xs">
                <td className="px-2 py-1">مثال: الوطن</td>
                <td className="px-2 py-1">مثال: يمنح</td>
                <td className="px-2 py-1">مثال: الأمان</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Area */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`
          relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
          transition-all duration-300
          ${dragOver 
            ? 'border-golden-500 bg-golden-500/10' 
            : 'border-midnight-600 hover:border-golden-500/50 hover:bg-midnight-700/30'
          }
          ${uploading ? 'pointer-events-none opacity-50' : ''}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileChange}
          className="hidden"
        />

        {uploading ? (
          <div className="flex flex-col items-center">
            <svg className="w-12 h-12 text-golden-400 animate-spin mb-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-golden-400 font-arabic">جاري رفع ومعالجة الملف...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <svg className="w-12 h-12 text-midnight-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <p className="text-white font-arabic mb-2">
              اسحب وأفلت ملف Excel هنا
            </p>
            <p className="text-midnight-400 font-arabic text-sm">
              أو انقر لاختيار ملف
            </p>
            <p className="text-midnight-500 font-arabic text-xs mt-2">
              .xlsx أو .xls
            </p>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-4 p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400 font-arabic text-sm animate-fadeIn">
          {error}
        </div>
      )}

      {/* Success Result */}
      {result && (
        <div className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl animate-fadeIn">
          <div className="flex items-center gap-2 mb-3">
            <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-emerald-400 font-arabic font-bold">تم رفع الملف بنجاح!</span>
          </div>
          
          <div className="grid grid-cols-2 gap-3 text-sm font-arabic">
            <div className="p-2 bg-midnight-800/50 rounded-lg">
              <span className="text-midnight-400">إجمالي الصفوف:</span>
              <span className="text-white mr-2">{result.totalRows}</span>
            </div>
            <div className="p-2 bg-midnight-800/50 rounded-lg">
              <span className="text-midnight-400">كلمات جديدة:</span>
              <span className="text-emerald-400 mr-2">{result.nodesCreated}</span>
            </div>
            <div className="p-2 bg-midnight-800/50 rounded-lg">
              <span className="text-midnight-400">علاقات جديدة:</span>
              <span className="text-emerald-400 mr-2">{result.relationshipsCreated}</span>
            </div>
            <div className="p-2 bg-midnight-800/50 rounded-lg">
              <span className="text-midnight-400">أنواع علاقات جديدة:</span>
              <span className="text-emerald-400 mr-2">{result.relationshipTypesCreated}</span>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div className="mt-3 p-2 bg-red-500/10 rounded-lg">
              <p className="text-red-400 font-arabic text-sm mb-1">أخطاء ({result.errors.length}):</p>
              <ul className="text-red-300 text-xs font-arabic space-y-1 max-h-24 overflow-y-auto">
                {result.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ExcelUpload;

