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
    <div className="page-shell-narrow">
      <div className="space-y-6">
        <div>
          <p className="page-kicker">Import</p>
          <h2 className="page-title mt-2">
            导入文章
          </h2>
          <p className="page-description">
            Paste an English article and save it to your local library.
          </p>
        </div>

        {error && (
          <div className="message-error">
            {error}
          </div>
        )}

        <section className="surface-card">
          <div className="space-y-4">
            <div>
              <label className="form-label">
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
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">
                Author / Source
              </label>
              <input
                type="text"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                placeholder="Optional source"
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">
                Category
              </label>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as ArticleCategory)}
                className="form-control"
              >
                {categories.map((categoryOption) => (
                  <option key={categoryOption} value={categoryOption}>
                    {categoryOption}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">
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
                className="form-control resize-y py-3"
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleSaveAndRead}
                disabled={isSaving}
                className="btn-primary flex-1 py-3"
              >
                {isSaving ? 'Saving...' : 'Save and Read'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn-secondary flex-1 py-3"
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
