import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Ontology } from '../types/graph';
import { getOntologies } from '../services/api';

interface OntologyContextType {
  ontologies: Ontology[];
  selectedOntology: Ontology | null;
  setSelectedOntology: (ontology: Ontology | null) => void;
  refreshOntologies: () => Promise<void>;
  loading: boolean;
}

const OntologyContext = createContext<OntologyContextType | undefined>(undefined);

export function OntologyProvider({ children }: { children: ReactNode }) {
  const [ontologies, setOntologies] = useState<Ontology[]>([]);
  const [selectedOntology, setSelectedOntology] = useState<Ontology | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshOntologies = async () => {
    try {
      const data = await getOntologies();
      setOntologies(data);
      
      // If current selection is deleted, clear it
      if (selectedOntology && !data.find(o => o.id === selectedOntology.id)) {
        setSelectedOntology(null);
      }
    } catch (error) {
      console.error('Error fetching ontologies:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshOntologies();
  }, []);

  // Persist selection in localStorage
  useEffect(() => {
    if (selectedOntology) {
      localStorage.setItem('selectedOntologyId', selectedOntology.id);
    } else {
      localStorage.removeItem('selectedOntologyId');
    }
  }, [selectedOntology]);

  // Restore selection from localStorage on load
  useEffect(() => {
    const savedId = localStorage.getItem('selectedOntologyId');
    if (savedId && ontologies.length > 0) {
      const found = ontologies.find(o => o.id === savedId);
      if (found) {
        setSelectedOntology(found);
      }
    }
  }, [ontologies]);

  return (
    <OntologyContext.Provider
      value={{
        ontologies,
        selectedOntology,
        setSelectedOntology,
        refreshOntologies,
        loading
      }}
    >
      {children}
    </OntologyContext.Provider>
  );
}

export function useOntology() {
  const context = useContext(OntologyContext);
  if (context === undefined) {
    throw new Error('useOntology must be used within an OntologyProvider');
  }
  return context;
}

