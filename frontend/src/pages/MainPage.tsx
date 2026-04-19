import { useState, useEffect, useCallback } from 'react';
import GraphVisualization from '../components/GraphVisualization';
import SearchBar from '../components/SearchBar';
import ResultsTable from '../components/ResultsTable';
import AnalyticsPanel from '../components/AnalyticsPanel';
import { GraphData } from '../types/graph';
import { getGraphData, searchGraph } from '../services/api';
import { useOntology } from '../contexts/OntologyContext';

function MainPage() {
  const { selectedOntology } = useOntology();
  const [graphData, setGraphData] = useState<GraphData>({ nodes: [], relationships: [] });
  const [displayData, setDisplayData] = useState<GraphData>({ nodes: [], relationships: [] });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'graph' | 'table'>('graph');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  const fetchGraphData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGraphData(selectedOntology?.id);
      setGraphData(data);
      setDisplayData(data);
    } catch (error) {
      console.error('Error fetching graph data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedOntology?.id]);

  useEffect(() => {
    fetchGraphData();
  }, [fetchGraphData]);

  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setDisplayData(graphData);
      setIsSearching(false);
      return;
    }

    try {
      setIsSearching(true);
      const results = await searchGraph(query, selectedOntology?.id);
      setDisplayData(results);
    } catch (error) {
      console.error('Error searching:', error);
      setDisplayData({ nodes: [], relationships: [] });
    }
  }, [graphData, selectedOntology?.id]);

  const handleClearSearch = () => {
    setSearchQuery('');
    setDisplayData(graphData);
    setIsSearching(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-golden-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-golden-400 text-xl font-arabic">جاري تحميل الشبكة...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Selected Ontology Banner */}
      {selectedOntology && (
        <div 
          className="px-4 py-2 border-b"
          style={{ 
            backgroundColor: `${selectedOntology.color}15`,
            borderColor: `${selectedOntology.color}30`
          }}
        >
          <div className="max-w-7xl mx-auto flex items-center gap-3">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: selectedOntology.color }}
            />
            <span className="text-sm font-arabic" style={{ color: selectedOntology.color }}>
              {selectedOntology.name}
            </span>
            {selectedOntology.description && (
              <span className="text-midnight-500 text-sm font-arabic">— {selectedOntology.description}</span>
            )}
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="bg-midnight-800/60 backdrop-blur-sm border-b border-midnight-600/50 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[300px] max-w-xl">
            <SearchBar
              value={searchQuery}
              onSearch={handleSearch}
              onClear={handleClearSearch}
            />
          </div>

          {/* View Toggle & Stats */}
          <div className="flex items-center gap-4">
            {/* Stats */}
            <div className="hidden sm:flex items-center gap-4 text-sm font-arabic">
              <span className="text-midnight-300">
                الكلمات: <span className="text-golden-400">{displayData.nodes.length}</span>
              </span>
              <span className="text-midnight-300">
                العلاقات: <span className="text-golden-400">{displayData.relationships.length}</span>
              </span>
            </div>

            {/* View Mode Toggle */}
            <div className="flex bg-midnight-700/50 rounded-lg p-1 border border-midnight-600/50">
              <button
                onClick={() => setViewMode('graph')}
                className={`px-4 py-2 rounded-md font-arabic text-sm transition-all duration-200 ${
                  viewMode === 'graph'
                    ? 'bg-golden-500 text-midnight-900'
                    : 'text-midnight-300 hover:text-white'
                }`}
              >
                شبكة
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-4 py-2 rounded-md font-arabic text-sm transition-all duration-200 ${
                  viewMode === 'table'
                    ? 'bg-golden-500 text-midnight-900'
                    : 'text-midnight-300 hover:text-white'
                }`}
              >
                جدول
              </button>
            </div>

            {/* Analytics Toggle */}
            <button
              onClick={() => setShowAnalytics(!showAnalytics)}
              className={`p-2 rounded-lg transition-colors ${
                showAnalytics
                  ? 'bg-golden-500/20 text-golden-400 border border-golden-500/30'
                  : 'text-midnight-300 hover:text-golden-400 hover:bg-midnight-700/50'
              }`}
              title="استعلامات سريعة"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </button>

            {/* Refresh Button */}
            <button
              onClick={fetchGraphData}
              className="p-2 text-midnight-300 hover:text-golden-400 hover:bg-midnight-700/50 rounded-lg transition-colors"
              title="تحديث"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Search Status */}
      {isSearching && searchQuery && (
        <div className="bg-golden-500/10 border-b border-golden-500/30 px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <span className="text-golden-400 font-arabic text-sm">
              نتائج البحث عن: "{searchQuery}" ({displayData.nodes.length} كلمة، {displayData.relationships.length} علاقة)
            </span>
            <button
              onClick={handleClearSearch}
              className="text-golden-400 hover:text-golden-300 text-sm font-arabic"
            >
              مسح البحث
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 relative flex">
        {/* Graph/Table View */}
        <div className={`flex-1 relative ${showAnalytics ? 'lg:w-2/3' : 'w-full'}`}>
          {displayData.nodes.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <svg className="w-24 h-24 text-midnight-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <h3 className="text-xl text-midnight-400 font-arabic mb-2">
                  {isSearching ? 'لا توجد نتائج' : 'لا توجد بيانات'}
                </h3>
                <p className="text-midnight-500 font-arabic">
                  {isSearching 
                    ? 'جرب البحث بكلمات مختلفة'
                    : selectedOntology 
                      ? 'ابدأ بإضافة كلمات وعلاقات لهذه الأنطولوجيا'
                      : 'ابدأ بإضافة كلمات وعلاقات من صفحة الإدخال'
                  }
                </p>
              </div>
            </div>
          ) : viewMode === 'graph' ? (
            <GraphVisualization data={displayData} />
          ) : (
            <ResultsTable data={displayData} />
          )}
        </div>

        {/* Analytics Panel */}
        {showAnalytics && (
          <div className="hidden lg:block w-1/3 border-r border-midnight-600/50 overflow-y-auto p-4">
            <AnalyticsPanel />
          </div>
        )}

        {/* Mobile Analytics Panel */}
        {showAnalytics && (
          <div className="lg:hidden fixed inset-0 bg-midnight-900/90 z-50 overflow-y-auto p-4">
            <div className="max-w-lg mx-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-golden-400 font-arabic">استعلامات سريعة</h2>
                <button
                  onClick={() => setShowAnalytics(false)}
                  className="p-2 text-midnight-400 hover:text-white hover:bg-midnight-700/50 rounded-lg"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <AnalyticsPanel />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MainPage;
