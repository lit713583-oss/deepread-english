import { useState } from 'react';
import { PageShell, PageHeader, PageSection } from './PageShell';
import { SentenceAnalysisCard, type AnalysisData } from './SentenceAnalysisCard';
import { SentenceToolbar } from './SentenceToolbar';
import { createDefaultActions } from './sentenceToolbarActions';

interface Sentence {
  id: string;
  text: string;
  source: string;
  status: 'new' | 'learning' | 'mastered' | 'needs_review' | 'ignored';
}

interface ReadingInterfaceProps {
  title?: string;
  subtitle?: string;
  sentences?: Sentence[];
}

export function ReadingInterface({
  title = 'Close Reading',
  subtitle = 'Deep analysis of selected sentences',
  sentences = [],
}: ReadingInterfaceProps) {
  const [selectedSentenceId, setSelectedSentenceId] = useState<string | null>(null);
  const [selectedText, setSelectedText] = useState<string>('');
  const [analysisCards, setAnalysisCards] = useState<Record<string, AnalysisData>>({});

  // Mock analysis data for each sentence
  const mockAnalysisData: Record<string, AnalysisData> = {
    sentence1: {
      sentence: 'The unprecedented advancement in artificial intelligence has fundamentally altered the trajectory of technological innovation.',
      source: 'The Future of AI - Chapter 2',
      status: 'learning',
      translation: '人工智能的前所未有的进步从根本上改变了技术创新的轨迹。',
      structure: {
        subject: 'The unprecedented advancement in artificial intelligence',
        verb: 'has altered',
        object: 'the trajectory of technological innovation',
        modifiers: ['fundamentally'],
        analysis: 'Complex sentence with noun phrase as subject. Present perfect tense indicates ongoing relevance to the present.',
      },
      logicalRelation: {
        type: 'Cause-Effect',
        connectors: ['has altered'],
        analysis: 'The advancement (cause) leads to the change in trajectory (effect). The intensity is emphasized by "unprecedented" and "fundamentally".',
      },
      keyVocabulary: [
        {
          word: 'unprecedented',
          meaning: 'never done or known before',
          type: 'adjective',
          importance: 'high',
        },
        {
          word: 'advancement',
          meaning: 'progress or improvement',
          type: 'noun',
          importance: 'high',
        },
        {
          word: 'trajectory',
          meaning: 'the path followed by a moving object',
          type: 'noun',
          importance: 'medium',
        },
      ],
      generatedAt: new Date().toISOString(),
      metadata: {
        articleTitle: 'The Future of Artificial Intelligence',
        paragraphIndex: 1,
      },
    },
    sentence2: {
      sentence: 'Mitigating climate change requires coordinated global efforts across multiple sectors including energy, transportation, and agriculture.',
      source: 'Climate Change Today - Section 1',
      status: 'new',
      translation: '缓解气候变化需要跨越能源、运输和农业等多个部门的全球协调努力。',
      structure: {
        subject: 'Mitigating climate change',
        verb: 'requires',
        object: 'coordinated global efforts across multiple sectors',
        modifiers: ['including energy, transportation, and agriculture'],
        analysis: 'Gerund phrase as subject. Object contains prepositional phrase showing scope.',
      },
      logicalRelation: {
        type: 'Requirement-Action',
        connectors: ['requires'],
        analysis: 'Establishes what is necessary (mitigation requires efforts). The inclusivity shown by "multiple sectors" emphasizes complexity.',
      },
      keyVocabulary: [
        {
          word: 'mitigate',
          meaning: 'to make less severe or serious',
          type: 'verb',
          importance: 'high',
        },
        {
          word: 'coordinated',
          meaning: 'organized to work together effectively',
          type: 'adjective',
          importance: 'medium',
        },
        {
          word: 'sectors',
          meaning: 'distinct areas or parts of an economy',
          type: 'noun',
          importance: 'medium',
        },
      ],
      generatedAt: new Date().toISOString(),
      metadata: {
        articleTitle: 'Climate Change and Global Warming',
        paragraphIndex: 2,
      },
    },
    sentence3: {
      sentence: 'The nuanced understanding of cognitive processes reveals how learning integrates emotion, memory, and conscious attention in complex interplay.',
      source: 'Learning Psychology - Chapter 3',
      status: 'mastered',
      translation: '对认知过程的细致理解揭示了学习如何在复杂的相互作用中整合情感、记忆和有意识的注意力。',
      structure: {
        subject: 'The nuanced understanding of cognitive processes',
        verb: 'reveals',
        object: 'how learning integrates emotion, memory, and conscious attention in complex interplay',
        modifiers: [],
        analysis: 'Main clause with object clause. The object clause itself contains a gerund phrase "how learning integrates...".',
      },
      logicalRelation: {
        type: 'Discovery-Revelation',
        connectors: ['reveals'],
        analysis: 'Shows causal relationship between understanding and knowledge discovery. Lists three parallel elements connected by "and".',
      },
      keyVocabulary: [
        {
          word: 'nuanced',
          meaning: 'having fine shades of meaning or feeling',
          type: 'adjective',
          importance: 'high',
        },
        {
          word: 'cognitive',
          meaning: 'relating to mental processes',
          type: 'adjective',
          importance: 'high',
        },
        {
          word: 'interplay',
          meaning: 'the interaction of two or more things',
          type: 'noun',
          importance: 'medium',
        },
      ],
      generatedAt: new Date().toISOString(),
      metadata: {
        articleTitle: 'The Psychology of Learning',
        paragraphIndex: 1,
      },
    },
  };

  const handleSentenceSelect = (sentence: Sentence) => {
    setSelectedSentenceId(sentence.id);
    setSelectedText(sentence.text);

    // Initialize analysis data if not exists
    if (!analysisCards[sentence.id]) {
      const mockData = mockAnalysisData[sentence.id] || {
        sentence: sentence.text,
        source: sentence.source,
        status: sentence.status,
        translation: `Translation of: ${sentence.text}`,
      };
      setAnalysisCards((prev) => ({
        ...prev,
        [sentence.id]: mockData,
      }));
    }
  };

  const toolbarActions = createDefaultActions(
    () => {
      if (selectedSentenceId) {
        setAnalysisCards((prev) => ({
          ...prev,
          [selectedSentenceId]: {
            ...prev[selectedSentenceId],
            translation: mockAnalysisData[selectedSentenceId]?.translation || 'Translation loaded',
          },
        }));
      }
    },
    () => {
      if (selectedSentenceId) {
        setAnalysisCards((prev) => ({
          ...prev,
          [selectedSentenceId]: {
            ...prev[selectedSentenceId],
            structure: mockAnalysisData[selectedSentenceId]?.structure,
          },
        }));
      }
    },
    () => {
      if (selectedSentenceId) {
        setAnalysisCards((prev) => ({
          ...prev,
          [selectedSentenceId]: {
            ...prev[selectedSentenceId],
            logicalRelation: mockAnalysisData[selectedSentenceId]?.logicalRelation,
          },
        }));
      }
    },
    () => {
      console.log('Learn action triggered');
    },
    () => {
      console.log('Share action triggered');
    }
  );

  // Demo sentences
  const demoSentences: Sentence[] =
    sentences.length > 0
      ? sentences
      : [
          {
            id: 'sentence1',
            text: 'The unprecedented advancement in artificial intelligence has fundamentally altered the trajectory of technological innovation.',
            source: 'The Future of AI',
            status: 'learning',
          },
          {
            id: 'sentence2',
            text: 'Mitigating climate change requires coordinated global efforts across multiple sectors including energy, transportation, and agriculture.',
            source: 'Climate Change Today',
            status: 'new',
          },
          {
            id: 'sentence3',
            text: 'The nuanced understanding of cognitive processes reveals how learning integrates emotion, memory, and conscious attention in complex interplay.',
            source: 'Learning Psychology',
            status: 'mastered',
          },
        ];

  return (
    <PageShell>
      <PageHeader title={title} subtitle={subtitle} />

      <PageSection className="pb-32">
        <div className="space-y-6">
          {/* Analysis Cards */}
          {demoSentences.map((sentence) => (
            <div key={sentence.id}>
              <div
                className="mb-3 cursor-pointer"
                onClick={() => handleSentenceSelect(sentence)}
              >
                <div
                  className={`rounded-lg border-2 transition-all duration-200 p-3 ${
                    selectedSentenceId === sentence.id
                      ? 'border-blue-500 bg-blue-50/50 dark:border-blue-400 dark:bg-blue-900/20'
                      : 'border-slate-200 bg-white/50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-slate-600'
                  }`}
                >
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {sentence.text}
                  </p>
                </div>
              </div>

              {selectedSentenceId === sentence.id && analysisCards[sentence.id] && (
                <SentenceAnalysisCard
                  data={analysisCards[sentence.id]}
                  onCopy={() => {
                    console.log('Copied');
                  }}
                  onShare={() => {
                    console.log('Share triggered');
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </PageSection>

      {/* Sentence Toolbar */}
      <SentenceToolbar
        isVisible={selectedSentenceId !== null}
        selectedText={selectedText}
        actions={toolbarActions}
        onClose={() => {
          setSelectedSentenceId(null);
          setSelectedText('');
        }}
      />
    </PageShell>
  );
}
