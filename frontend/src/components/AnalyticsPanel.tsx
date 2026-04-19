import { useState, useEffect, useCallback } from 'react';
import { useOntology } from '../contexts/OntologyContext';
import {
  getMostConnectedNodes,
  getOrphanNodes,
  getRelationshipDistribution,
  getNodeDistribution,
  getAnalyticsSummary,
  findPath,
  MostConnectedNode,
  OrphanNode,
  DistributionItem,
  AnalyticsSummary,
  PathResult
} from '../services/api';

type QueryType = 'summary' | 'most-connected' | 'orphans' | 'rel-distribution' | 'node-distribution' | 'path';

interface QueryOption {
  id: QueryType;
  label: string;
  icon: string;
  description: string;
}

const QUERIES: QueryOption[] = [
  { id: 'summary', label: 'ملخص الشبكة', icon: '📊', description: 'إحصائيات عامة عن الشبكة' },
  { id: 'most-connected', label: 'الكلمات الأكثر ارتباطاً', icon: '🔗', description: 'الكلمات التي لديها أكبر عدد من العلاقات' },
  { id: 'orphans', label: 'كلمات بدون علاقات', icon: '🏝️', description: 'الكلمات التي ليس لها أي علاقات' },
  { id: 'rel-distribution', label: 'توزيع أنواع العلاقات', icon: '📈', description: 'عدد كل نوع من العلاقات' },
  { id: 'node-distribution', label: 'توزيع أنواع الكلمات', icon: '🏷️', description: 'عدد كل نوع من الكلمات' },
  { id: 'path', label: 'أقصر مسار', icon: '🛤️', description: 'البحث عن أقصر مسار بين كلمتين' },
];

export default function AnalyticsPanel() {
  const { selectedOntology } = useOntology();
  const [activeQuery, setActiveQuery] = useState<QueryType>('summary');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Results state
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [mostConnected, setMostConnected] = useState<MostConnectedNode[]>([]);
  const [orphans, setOrphans] = useState<OrphanNode[]>([]);
  const [relDistribution, setRelDistribution] = useState<DistributionItem[]>([]);
  const [nodeDistribution, setNodeDistribution] = useState<DistributionItem[]>([]);
  
  // Path finder state
  const [pathFrom, setPathFrom] = useState('');
  const [pathTo, setPathTo] = useState('');
  const [pathResult, setPathResult] = useState<PathResult | null>(null);

  const executeQuery = useCallback(async (queryType: QueryType) => {
    setLoading(true);
    setError('');
    
    try {
      switch (queryType) {
        case 'summary':
          const summaryData = await getAnalyticsSummary(selectedOntology?.id);
          setSummary(summaryData);
          break;
        case 'most-connected':
          const connectedData = await getMostConnectedNodes(selectedOntology?.id, 10);
          setMostConnected(connectedData);
          break;
        case 'orphans':
          const orphanData = await getOrphanNodes(selectedOntology?.id);
          setOrphans(orphanData);
          break;
        case 'rel-distribution':
          const relData = await getRelationshipDistribution(selectedOntology?.id);
          setRelDistribution(relData);
          break;
        case 'node-distribution':
          const nodeData = await getNodeDistribution(selectedOntology?.id);
          setNodeDistribution(nodeData);
          break;
      }
    } catch (err) {
      console.error('Error executing query:', err);
      setError('فشل في تنفيذ الاستعلام');
    } finally {
      setLoading(false);
    }
  }, [selectedOntology?.id]);

  useEffect(() => {
    if (activeQuery !== 'path') {
      executeQuery(activeQuery);
    }
  }, [activeQuery, executeQuery]);

  const handleFindPath = async () => {
    if (!pathFrom.trim() || !pathTo.trim()) {
      setError('الرجاء إدخال كلمتي البداية والنهاية');
      return;
    }
    
    setLoading(true);
    setError('');
    setPathResult(null);
    
    try {
      const result = await findPath(pathFrom.trim(), pathTo.trim());
      setPathResult(result);
    } catch (err) {
      console.error('Error finding path:', err);
      setError('فشل في البحث عن المسار');
    } finally {
      setLoading(false);
    }
  };

  const renderResults = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-3 border-golden-400 border-t-transparent rounded-full animate-spin"></div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-400 font-arabic text-center">
          {error}
        </div>
      );
    }

    switch (activeQuery) {
      case 'summary':
        return summary ? (
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-midnight-700/50 rounded-xl border border-midnight-600/30">
              <div className="text-3xl font-bold text-golden-400 mb-1">{summary.totalNodes}</div>
              <div className="text-midnight-400 font-arabic text-sm">إجمالي الكلمات</div>
            </div>
            <div className="p-4 bg-midnight-700/50 rounded-xl border border-midnight-600/30">
              <div className="text-3xl font-bold text-emerald-400 mb-1">{summary.totalRelationships}</div>
              <div className="text-midnight-400 font-arabic text-sm">إجمالي العلاقات</div>
            </div>
            <div className="p-4 bg-midnight-700/50 rounded-xl border border-midnight-600/30">
              <div className="text-3xl font-bold text-blue-400 mb-1">{summary.averageRelationshipsPerNode}</div>
              <div className="text-midnight-400 font-arabic text-sm">متوسط العلاقات لكل كلمة</div>
            </div>
            <div className="p-4 bg-midnight-700/50 rounded-xl border border-midnight-600/30">
              <div className="text-3xl font-bold text-purple-400 mb-1">{summary.maxRelationshipsOnNode}</div>
              <div className="text-midnight-400 font-arabic text-sm">أكبر عدد علاقات لكلمة</div>
            </div>
          </div>
        ) : null;

      case 'most-connected':
        return mostConnected.length > 0 ? (
          <div className="space-y-2">
            {mostConnected.map((node, index) => (
              <div
                key={node.name}
                className="flex items-center justify-between p-3 bg-midnight-700/50 rounded-xl border border-midnight-600/30"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 flex items-center justify-center bg-golden-500/20 text-golden-400 rounded-full text-sm font-bold">
                    {index + 1}
                  </span>
                  <div>
                    <span className="text-white font-arabic">{node.name}</span>
                    <span className="mr-2 px-2 py-0.5 text-xs rounded-full bg-emerald-500/20 text-emerald-400 font-arabic">
                      {node.type}
                    </span>
                  </div>
                </div>
                <div className="text-golden-400 font-bold">{node.relationshipCount} علاقة</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-midnight-400 py-8 font-arabic">لا توجد كلمات</div>
        );

      case 'orphans':
        return orphans.length > 0 ? (
          <div className="space-y-2">
            <div className="text-midnight-300 font-arabic text-sm mb-3">
              وُجدت {orphans.length} كلمة بدون علاقات
            </div>
            {orphans.map(node => (
              <div
                key={node.name}
                className="flex items-center justify-between p-3 bg-midnight-700/50 rounded-xl border border-midnight-600/30"
              >
                <span className="text-white font-arabic">{node.name}</span>
                <span className="px-2 py-0.5 text-xs rounded-full bg-amber-500/20 text-amber-400 font-arabic">
                  {node.type}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="text-4xl mb-2">🎉</div>
            <div className="text-emerald-400 font-arabic">جميع الكلمات مرتبطة!</div>
          </div>
        );

      case 'rel-distribution':
        const maxRelCount = Math.max(...relDistribution.map(d => d.count), 1);
        return relDistribution.length > 0 ? (
          <div className="space-y-3">
            {relDistribution.map(item => (
              <div key={item.type} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white font-arabic">{item.type}</span>
                  <span className="text-golden-400">{item.count}</span>
                </div>
                <div className="h-2 bg-midnight-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-golden-500 to-golden-600 rounded-full transition-all duration-500"
                    style={{ width: `${(item.count / maxRelCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-midnight-400 py-8 font-arabic">لا توجد علاقات</div>
        );

      case 'node-distribution':
        const maxNodeCount = Math.max(...nodeDistribution.map(d => d.count), 1);
        const colors = ['emerald', 'blue', 'purple', 'amber', 'pink', 'cyan'];
        return nodeDistribution.length > 0 ? (
          <div className="space-y-3">
            {nodeDistribution.map((item, i) => (
              <div key={item.type} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white font-arabic">{item.type}</span>
                  <span className={`text-${colors[i % colors.length]}-400`}>{item.count}</span>
                </div>
                <div className="h-2 bg-midnight-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-${colors[i % colors.length]}-500 rounded-full transition-all duration-500`}
                    style={{ width: `${(item.count / maxNodeCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-midnight-400 py-8 font-arabic">لا توجد كلمات</div>
        );

      case 'path':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-midnight-300 font-arabic text-sm mb-1">من</label>
                <input
                  type="text"
                  value={pathFrom}
                  onChange={(e) => setPathFrom(e.target.value)}
                  placeholder="كلمة البداية..."
                  className="w-full px-3 py-2 bg-midnight-700/50 border border-midnight-600 rounded-lg text-white font-arabic placeholder-midnight-500 focus:outline-none focus:border-golden-500 text-sm"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-midnight-300 font-arabic text-sm mb-1">إلى</label>
                <input
                  type="text"
                  value={pathTo}
                  onChange={(e) => setPathTo(e.target.value)}
                  placeholder="كلمة النهاية..."
                  className="w-full px-3 py-2 bg-midnight-700/50 border border-midnight-600 rounded-lg text-white font-arabic placeholder-midnight-500 focus:outline-none focus:border-golden-500 text-sm"
                  dir="rtl"
                />
              </div>
            </div>
            <button
              onClick={handleFindPath}
              disabled={loading || !pathFrom.trim() || !pathTo.trim()}
              className="w-full py-2 bg-golden-500/20 text-golden-400 rounded-lg font-arabic hover:bg-golden-500/30 transition-colors disabled:opacity-50 border border-golden-500/30"
            >
              {loading ? 'جاري البحث...' : 'بحث عن المسار'}
            </button>
            
            {pathResult && (
              <div className={`p-4 rounded-xl border ${pathResult.found ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'}`}>
                {pathResult.found ? (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-emerald-400 font-arabic">تم العثور على مسار!</span>
                      <span className="text-midnight-400 text-sm font-arabic">({pathResult.pathLength} خطوة)</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {pathResult.nodes?.map((node, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="px-3 py-1 bg-midnight-700 rounded-lg text-white font-arabic text-sm">
                            {node}
                          </span>
                          {i < (pathResult.nodes?.length || 0) - 1 && (
                            <span className="text-golden-400 text-xs">
                              ← {pathResult.relationships?.[i]} ←
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-amber-400 font-arabic text-center">
                    {pathResult.message || 'لا يوجد مسار بين هاتين الكلمتين'}
                  </div>
                )}
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-midnight-800/40 backdrop-blur-sm rounded-2xl border border-midnight-600/50 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-midnight-600/50 bg-midnight-800/30">
        <h3 className="text-lg font-bold text-golden-400 font-arabic flex items-center gap-2">
          <span>📊</span>
          استعلامات سريعة
        </h3>
      </div>

      {/* Query Tabs */}
      <div className="px-4 py-3 border-b border-midnight-600/50 overflow-x-auto">
        <div className="flex gap-2 min-w-max">
          {QUERIES.map(query => (
            <button
              key={query.id}
              onClick={() => setActiveQuery(query.id)}
              className={`px-3 py-2 rounded-lg font-arabic text-sm whitespace-nowrap transition-all duration-200 flex items-center gap-2 ${
                activeQuery === query.id
                  ? 'bg-golden-500/20 text-golden-400 border border-golden-500/30'
                  : 'text-midnight-300 hover:text-white hover:bg-midnight-700/50'
              }`}
              title={query.description}
            >
              <span>{query.icon}</span>
              {query.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="p-4">
        {renderResults()}
      </div>
    </div>
  );
}

