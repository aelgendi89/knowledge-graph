import { useState, useRef, useEffect } from 'react';
import { useOntology } from '../contexts/OntologyContext';
import { Ontology } from '../types/graph';

interface OntologySelectorProps {
  onManage?: () => void;
}

export default function OntologySelector({ onManage }: OntologySelectorProps) {
  const { ontologies, selectedOntology, setSelectedOntology, loading } = useOntology();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (ontology: Ontology | null) => {
    setSelectedOntology(ontology);
    setIsOpen(false);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-midnight-800/50 rounded-lg border border-midnight-600/50">
        <div className="w-4 h-4 border-2 border-golden-400 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-midnight-400 text-sm font-arabic">جاري التحميل...</span>
      </div>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-4 py-2 bg-midnight-800/50 rounded-lg border border-midnight-600/50 hover:border-golden-500/30 transition-all duration-200 min-w-[200px]"
      >
        {/* Color indicator */}
        <div 
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: selectedOntology?.color || '#6B7280' }}
        />
        
        {/* Label */}
        <span className="font-arabic text-sm flex-1 text-right truncate">
          {selectedOntology ? (
            <span className="text-golden-400">{selectedOntology.name}</span>
          ) : (
            <span className="text-midnight-400">جميع الأنطولوجيات</span>
          )}
        </span>
        
        {/* Arrow */}
        <svg 
          className={`w-4 h-4 text-midnight-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown menu */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-midnight-800 rounded-xl border border-midnight-600/50 shadow-xl z-50 overflow-hidden">
          {/* All ontologies option */}
          <button
            onClick={() => handleSelect(null)}
            className={`w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-midnight-700/50 transition-colors ${
              !selectedOntology ? 'bg-golden-500/10' : ''
            }`}
          >
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-midnight-400 to-midnight-600" />
            <span className="font-arabic text-sm text-midnight-300">جميع الأنطولوجيات</span>
            {!selectedOntology && (
              <svg className="w-4 h-4 text-golden-400 mr-auto" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>

          {/* Divider */}
          {ontologies.length > 0 && <div className="border-t border-midnight-600/50" />}

          {/* Ontology list */}
          <div className="max-h-[240px] overflow-y-auto">
            {ontologies.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <svg className="w-10 h-10 text-midnight-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <p className="text-midnight-500 font-arabic text-sm">لا توجد أنطولوجيات</p>
              </div>
            ) : (
              ontologies.map(ontology => (
                <button
                  key={ontology.id}
                  onClick={() => handleSelect(ontology)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-midnight-700/50 transition-colors ${
                    selectedOntology?.id === ontology.id ? 'bg-golden-500/10' : ''
                  }`}
                >
                  <div 
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: ontology.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-arabic text-sm text-white truncate">{ontology.name}</div>
                    {ontology.description && (
                      <div className="font-arabic text-xs text-midnight-400 truncate">{ontology.description}</div>
                    )}
                  </div>
                  {selectedOntology?.id === ontology.id && (
                    <svg className="w-4 h-4 text-golden-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </button>
              ))
            )}
          </div>

          {/* Manage button */}
          {onManage && (
            <>
              <div className="border-t border-midnight-600/50" />
              <button
                onClick={() => {
                  setIsOpen(false);
                  onManage();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-midnight-700/50 transition-colors"
              >
                <svg className="w-4 h-4 text-golden-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="font-arabic text-sm text-golden-400">إدارة الأنطولوجيات</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

