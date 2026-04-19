import { useState } from 'react';
import { GraphData } from '../types/graph';

interface ResultsTableProps {
  data: GraphData;
}

function ResultsTable({ data }: ResultsTableProps) {
  const [activeTab, setActiveTab] = useState<'nodes' | 'relationships'>('nodes');

  return (
    <div className="h-full overflow-auto p-4">
      <div className="max-w-6xl mx-auto">
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('nodes')}
            className={`px-5 py-2.5 rounded-xl font-arabic text-sm transition-all duration-200 ${
              activeTab === 'nodes'
                ? 'bg-golden-500 text-midnight-900 shadow-lg shadow-golden-500/20'
                : 'bg-midnight-800/50 text-midnight-300 hover:bg-midnight-700/50 border border-midnight-600'
            }`}
          >
            الكلمات ({data.nodes.length})
          </button>
          <button
            onClick={() => setActiveTab('relationships')}
            className={`px-5 py-2.5 rounded-xl font-arabic text-sm transition-all duration-200 ${
              activeTab === 'relationships'
                ? 'bg-golden-500 text-midnight-900 shadow-lg shadow-golden-500/20'
                : 'bg-midnight-800/50 text-midnight-300 hover:bg-midnight-700/50 border border-midnight-600'
            }`}
          >
            العلاقات ({data.relationships.length})
          </button>
        </div>

        {/* Nodes Table */}
        {activeTab === 'nodes' && (
          <div className="bg-midnight-800/40 backdrop-blur-sm rounded-2xl border border-midnight-600/50 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-midnight-600/50">
                  <th className="px-6 py-4 text-right text-golden-400 font-arabic font-bold">#</th>
                  <th className="px-6 py-4 text-right text-golden-400 font-arabic font-bold">الكلمة</th>
                  <th className="px-6 py-4 text-right text-golden-400 font-arabic font-bold">النوع</th>
                </tr>
              </thead>
              <tbody>
                {data.nodes.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center text-midnight-400 font-arabic">
                      لا توجد كلمات
                    </td>
                  </tr>
                ) : (
                  data.nodes.map((node, index) => (
                    <tr
                      key={node.id}
                      className="border-b border-midnight-700/30 hover:bg-midnight-700/30 transition-colors"
                    >
                      <td className="px-6 py-4 text-midnight-400 font-arabic">{index + 1}</td>
                      <td className="px-6 py-4 text-white font-arabic text-lg">{node.name}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1.5 rounded-full text-sm bg-emerald-500/20 text-emerald-400 font-arabic">
                          {node.type}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Relationships Table */}
        {activeTab === 'relationships' && (
          <div className="bg-midnight-800/40 backdrop-blur-sm rounded-2xl border border-midnight-600/50 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-midnight-600/50">
                  <th className="px-6 py-4 text-right text-golden-400 font-arabic font-bold">#</th>
                  <th className="px-6 py-4 text-right text-golden-400 font-arabic font-bold">من</th>
                  <th className="px-6 py-4 text-right text-golden-400 font-arabic font-bold">العلاقة</th>
                  <th className="px-6 py-4 text-right text-golden-400 font-arabic font-bold">إلى</th>
                  <th className="px-6 py-4 text-right text-golden-400 font-arabic font-bold">التوضيح</th>
                </tr>
              </thead>
              <tbody>
                {data.relationships.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-midnight-400 font-arabic">
                      لا توجد علاقات
                    </td>
                  </tr>
                ) : (
                  data.relationships.map((rel, index) => (
                    <tr
                      key={rel.id}
                      className="border-b border-midnight-700/30 hover:bg-midnight-700/30 transition-colors"
                    >
                      <td className="px-6 py-4 text-midnight-400 font-arabic">{index + 1}</td>
                      <td className="px-6 py-4 text-white font-arabic">{rel.from}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1.5 rounded-full text-sm bg-golden-500/20 text-golden-400 font-arabic">
                          {rel.arabicType}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-white font-arabic">{rel.to}</td>
                      <td className="px-6 py-4 text-midnight-300 font-arabic text-sm">
                        {rel.explanation || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ResultsTable;

