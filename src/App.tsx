import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Reader } from './pages/Reader';
import { Vocabulary } from './pages/Vocabulary';
import { Settings } from './pages/Settings';
import { ImportArticle } from './pages/ImportArticle';
import { SentenceBank } from './pages/SentenceBank';
import { Review } from './pages/Review';
import { Backup } from './pages/Backup';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/reader" element={<Reader />} />
          <Route path="/import" element={<ImportArticle />} />
          <Route path="/vocabulary" element={<Vocabulary />} />
          <Route path="/sentences" element={<SentenceBank />} />
          <Route path="/review" element={<Review />} />
          <Route path="/backup" element={<Backup />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
