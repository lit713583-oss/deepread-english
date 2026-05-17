import { useState } from 'react';
import { PageShell, PageHeader, PageSection } from '../components/PageShell';
import { SentenceAnalysisCard, type AnalysisData } from '../components/SentenceAnalysisCard';
import { SentenceToolbar } from '../components/SentenceToolbar';
import { createDefaultActions } from '../components/sentenceToolbarActions';

/**
 * Standalone demo page showcasing all components with interactive features
 */
export function ComponentShowcase() {
  const [selectedSentenceId, setSelectedSentenceId] = useState<string | null>('demo1');

  const sampleAnalysis: AnalysisData = {
    sentence: 'The unprecedented advancement in artificial intelligence has fundamentally altered the trajectory of technological innovation.',
    source: 'The Future of AI - Chapter 2',
    status: 'learning',
    translation: 'Unprecedented refers to something never done before, emphasizing the novelty of AI advancements. The sentence uses present perfect tense to show ongoing impact.',
    structure: {
      subject: 'The unprecedented advancement in artificial intelligence',
      verb: 'has altered',
      object: 'the trajectory of technological innovation',
      modifiers: ['fundamentally'],
      analysis:
        'This is a complex sentence with an extended noun phrase as the subject. "The unprecedented advancement" is modified by "in artificial intelligence". The verb phrase "has altered" uses present perfect tense to indicate an action that started in the past and continues to have relevance. The adverb "fundamentally" modifies the verb, intensifying the degree of change.',
    },
    logicalRelation: {
      type: 'Cause-Effect',
      connectors: ['has altered'],
      analysis:
        'The sentence establishes a clear causal relationship: AI advancement (cause) → change in technological trajectory (effect). The intensity is emphasized through "unprecedented" and "fundamentally", suggesting this is a major shift.',
    },
    keyVocabulary: [
      {
        word: 'unprecedented',
        meaning: 'Never done or known before; having no precedent',
        type: 'adjective',
        importance: 'high',
      },
      {
        word: 'advancement',
        meaning: 'Progress or improvement in knowledge or skill',
        type: 'noun',
        importance: 'high',
      },
      {
        word: 'fundamentally',
        meaning: 'In a central or basic way; to the core',
        type: 'adverb',
        importance: 'medium',
      },
      {
        word: 'trajectory',
        meaning: 'The path or direction of movement',
        type: 'noun',
        importance: 'medium',
      },
      {
        word: 'technological',
        meaning: 'Related to technology or machines',
        type: 'adjective',
        importance: 'medium',
      },
    ],
    generatedAt: new Date().toISOString(),
    metadata: {
      articleTitle: 'The Future of Artificial Intelligence',
      paragraphIndex: 1,
    },
  };

  const toolbarActions = createDefaultActions(
    () => console.log('Translation requested'),
    () => console.log('Structure analysis requested'),
    () => console.log('Logical relation analysis requested'),
    () => console.log('Added to learning list'),
    () => console.log('Sentence shared')
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(sampleAnalysis.sentence);
    alert('Sentence copied to clipboard!');
  };

  const handleShare = () => {
    alert('Share functionality would open share dialog');
  };

  return (
    <PageShell>
      <PageHeader
        title="Component Showcase"
        subtitle="Interactive demonstration of all reading interface components"
      />

      <PageSection className="pb-32">
        <div className="space-y-8">
          {/* Component Description */}
          <div className="squircle rounded-2xl border border-white/40 bg-gradient-to-br from-blue-50/50 to-purple-50/50 p-6 dark:border-white/10 dark:from-blue-900/20 dark:to-purple-900/20">
            <h2 className="mb-3 text-xl font-bold text-slate-900 dark:text-white">
              Features Demonstrated
            </h2>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <li>✨ Smooth expand/collapse animations with content height tracking</li>
              <li>🎯 Status badges with contextual colors (new, learning, mastered, review, ignored)</li>
              <li>📊 Structured analysis sections: translation, sentence structure, logical relations</li>
              <li>🔤 Key vocabulary display with importance levels (high, medium, low)</li>
              <li>🎨 Gradient backgrounds, shadows, and hover effects for visual polish</li>
              <li>📱 Responsive design that adapts to different screen sizes</li>
              <li>🌙 Full dark mode support</li>
              <li>⌨️ Interactive toolbar with smooth bottom-up animation</li>
            </ul>
          </div>

          {/* Interactive Sentence Selection */}
          <div>
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              Click sentence to select:
            </h3>
            <div className="mb-4 rounded-lg border-2 border-blue-500 bg-blue-50/50 p-4 dark:border-blue-400 dark:bg-blue-900/20">
              <p className="text-base text-slate-800 dark:text-slate-200">
                {sampleAnalysis.sentence}
              </p>
            </div>
          </div>

          {/* Main Analysis Card */}
          <div>
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              Analysis Card (Click to Expand):
            </h3>
            <SentenceAnalysisCard
              data={sampleAnalysis}
              onCopy={handleCopy}
              onShare={handleShare}
            />
          </div>

          {/* Additional Demo Cards */}
          <div>
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
              More Examples:
            </h3>
            <div className="space-y-4">
              <SentenceAnalysisCard
                data={{
                  ...sampleAnalysis,
                  sentence: 'Mitigating climate change requires coordinated global efforts.',
                  source: 'Climate Change Report - Section 2',
                  status: 'new',
                  translation: '缓解气候变化需要全球协调的努力。',
                }}
              />
              <SentenceAnalysisCard
                data={{
                  ...sampleAnalysis,
                  sentence: 'The nuanced understanding reveals complex interplay.',
                  source: 'Psychology Today - Chapter 3',
                  status: 'mastered',
                  translation: '细致的理解揭示了复杂的相互作用。',
                  keyVocabulary: [
                    {
                      word: 'nuanced',
                      meaning: 'Having subtle variations',
                      type: 'adjective',
                      importance: 'high',
                    },
                  ],
                }}
              />
            </div>
          </div>

          {/* Notes */}
          <div className="squircle rounded-2xl border border-white/40 bg-gradient-to-br from-amber-50/50 to-orange-50/50 p-6 dark:border-white/10 dark:from-amber-900/20 dark:to-orange-900/20">
            <h2 className="mb-3 text-lg font-bold text-slate-900 dark:text-white">
              Implementation Notes
            </h2>
            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <p>
                <strong>PageShell:</strong> Provides gradient background and responsive container
              </p>
              <p>
                <strong>PageHeader:</strong> Title and subtitle with centered content
              </p>
              <p>
                <strong>PageSection:</strong> Main content area with 1120px max-width
              </p>
              <p>
                <strong>SentenceAnalysisCard:</strong> Expandable analysis with smooth animations
              </p>
              <p>
                <strong>SentenceToolbar:</strong> Bottom toolbar appears when sentence is selected
              </p>
              <p className="mt-3 italic">
                All components are styled with Tailwind CSS and support both light and dark modes.
              </p>
            </div>
          </div>
        </div>
      </PageSection>

      {/* Toolbar Demo */}
      <SentenceToolbar
        isVisible={selectedSentenceId !== null}
        selectedText="The unprecedented advancement in artificial intelligence..."
        actions={toolbarActions}
        onClose={() => {
          setSelectedSentenceId(null);
        }}
      />
    </PageShell>
  );
}

export default ComponentShowcase;
