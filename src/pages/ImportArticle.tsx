import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { storage } from '../lib/storage';
import type { Document } from '../types';

type ArticleCategory = NonNullable<Document['category']>;

const categories: ArticleCategory[] = ['IELTS', 'article', 'novel', 'academic'];

function createArticleId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `article_${Date.now()}`;
}

function splitParagraphs(content: string): string[] {
  return content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function countEnglishWords(content: string): number {
  return content.match(/[A-Za-z]+(?:[-'][A-Za-z]+)*/g)?.length ?? 0;
}

function createPreview(content: string): string {
  const compactContent = content.replace(/\s+/g, ' ').trim();
  return compactContent.length > 160 ? `${compactContent.slice(0, 160)}...` : compactContent;
}

export function ImportArticle() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('article');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveAndRead = () => {
    if (isSaving) {
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    const trimmedSource = source.trim();

    if (!trimmedTitle) {
      setError('Title cannot be empty.');
      return;
    }

    if (!trimmedContent) {
      setError('Content cannot be empty.');
      return;
    }

    const wordCount = countEnglishWords(trimmedContent);

    if (wordCount < 20) {
      setError('Content is too short. Please paste a fuller English passage before saving.');
      return;
    }

    setIsSaving(true);

    const now = new Date().toISOString();
    const article: Document = {
      id: createArticleId(),
      title: trimmedTitle,
      author: trimmedSource || undefined,
      source: trimmedSource || undefined,
      preview: createPreview(trimmedContent),
      content: trimmedContent,
      category,
      paragraphs: splitParagraphs(trimmedContent),
      wordCount,
      createdAt: now,
      updatedAt: now,
    };

    storage.addArticle(article);
    storage.saveCurrentArticleId(article.id);
    navigate('/reader');
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            📥 导入文章
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Paste an English article and save it to your local library.
          </p>
        </div>

        {error && (
          <div className="bg-red-100 dark:bg-red-900 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setError('');
                }}
                placeholder="Article title"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Author / Source
              </label>
              <input
                type="text"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                placeholder="Optional source"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as ArticleCategory)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories.map((categoryOption) => (
                  <option key={categoryOption} value={categoryOption}>
                    {categoryOption}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Content
              </label>
              <textarea
                value={content}
                onChange={(event) => {
                  setContent(event.target.value);
                  setError('');
                }}
                placeholder="Paste your English article here..."
                rows={14}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleSaveAndRead}
                disabled={isSaving}
                className="flex-1 px-6 py-3 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSaving ? 'Saving...' : 'Save and Read'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
