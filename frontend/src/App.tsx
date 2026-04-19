import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { OntologyProvider } from './contexts/OntologyContext';
import OntologySelector from './components/OntologySelector';
import MainPage from './pages/MainPage';
import InputPage from './pages/InputPage';
import OntologiesPage from './pages/OntologiesPage';

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      {/* Navigation Header */}
      <nav className="bg-midnight-900/80 backdrop-blur-sm border-b border-golden-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-golden-400 to-golden-600 flex items-center justify-center">
                <svg className="w-6 h-6 text-midnight-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-golden-400 font-arabic">
                شبكة المعرفة العربية
              </h1>
            </div>

            {/* Center - Ontology Selector */}
            <div className="hidden md:block">
              <OntologySelector onManage={() => navigate('/ontologies')} />
            </div>

            {/* Navigation Links */}
            <div className="flex items-center gap-2">
              <Link
                to="/"
                className={`px-4 py-2 rounded-lg font-arabic text-sm transition-all duration-200 ${
                  location.pathname === '/'
                    ? 'bg-golden-500/20 text-golden-400 border border-golden-500/30'
                    : 'text-midnight-200 hover:text-golden-400 hover:bg-midnight-800'
                }`}
              >
                عرض الشبكة
              </Link>
              <Link
                to="/input"
                className={`px-4 py-2 rounded-lg font-arabic text-sm transition-all duration-200 ${
                  location.pathname === '/input'
                    ? 'bg-golden-500/20 text-golden-400 border border-golden-500/30'
                    : 'text-midnight-200 hover:text-golden-400 hover:bg-midnight-800'
                }`}
              >
                إدخال البيانات
              </Link>
              <Link
                to="/ontologies"
                className={`px-4 py-2 rounded-lg font-arabic text-sm transition-all duration-200 ${
                  location.pathname === '/ontologies'
                    ? 'bg-golden-500/20 text-golden-400 border border-golden-500/30'
                    : 'text-midnight-200 hover:text-golden-400 hover:bg-midnight-800'
                }`}
              >
                الأنطولوجيات
              </Link>
            </div>
          </div>

          {/* Mobile Ontology Selector */}
          <div className="md:hidden pb-3">
            <OntologySelector onManage={() => navigate('/ontologies')} />
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>
        <Routes>
          <Route path="/" element={<MainPage />} />
          <Route path="/input" element={<InputPage />} />
          <Route path="/ontologies" element={<OntologiesPage />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <OntologyProvider>
      <AppContent />
    </OntologyProvider>
  );
}

export default App;
