import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Reader } from './pages/Reader';
import { Vocabulary } from './pages/Vocabulary';
import { VocabularyDetail } from './pages/VocabularyDetail';
import { Settings } from './pages/Settings';
import { ImportArticle } from './pages/ImportArticle';
import { Library } from './pages/Library';
import { SentenceBank } from './pages/SentenceBank';
import { Review } from './pages/Review';
import { Backup } from './pages/Backup';
import ComponentShowcase from './pages/ComponentShowcase';
import SentenceBankDemo from './pages/SentenceBankNew';
import DeepReadDemo from './pages/DeepReadDemo';
import { TypingPractice } from './pages/TypingPractice';
import { SynonymFlashcard } from './pages/SynonymFlashcard';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/reader" element={<Reader />} />
          <Route path="/library" element={<Library />} />
          <Route path="/import" element={<ImportArticle />} />
          <Route path="/vocabulary/:id" element={<VocabularyDetail />} />
          <Route path="/vocabulary" element={<Vocabulary />} />
          <Route path="/sentences" element={<SentenceBank />} />
          <Route path="/review" element={<Review />} />
          <Route path="/backup" element={<Backup />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/reading-showcase" element={<ComponentShowcase />} />
          <Route path="/deep-reading" element={<SentenceBankDemo />} />
          <Route path="/deep-read-demo" element={<DeepReadDemo />} />
          <Route path="/typing-practice" element={<TypingPractice />} />
          <Route path="/synonym-flashcard" element={<SynonymFlashcard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
