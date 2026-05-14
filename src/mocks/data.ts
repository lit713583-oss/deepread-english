import type { Document, WordEntry } from '../types';

export const mockDocuments: Document[] = [
  {
    id: '1',
    title: 'The Future of Artificial Intelligence',
    author: 'Tech Weekly',
    sourceType: 'sample',
    fileType: 'text',
    category: 'article',
    preview: 'Artificial intelligence is rapidly transforming the world. In this article, we explore...',
    content: `Artificial intelligence is rapidly transforming the world around us. From healthcare to finance, AI technologies are revolutionizing how we work and live. In this comprehensive article, we explore the current state of AI development, its potential applications, and the challenges that lie ahead.

The field of artificial intelligence has made remarkable progress in recent years. Machine learning algorithms can now recognize images with higher accuracy than humans, and natural language processing systems can understand context and nuance in written text. These advances are not merely academic—they are driving real-world changes in industry and society.

One of the most promising applications of AI is in healthcare. Diagnostic systems powered by machine learning can analyze medical images and detect diseases earlier than traditional methods. This has the potential to save millions of lives. Similarly, in the financial sector, AI algorithms are being used to detect fraud, predict market trends, and optimize investment strategies.

However, the rapid advancement of AI also raises important questions about ethics, privacy, and employment. As AI systems become more powerful and more widely deployed, we must carefully consider the implications for society. Questions of algorithmic bias, data privacy, and job displacement need to be addressed thoughtfully and comprehensively.

Looking forward, the trajectory of AI development will be shaped by both technological progress and human choices. By working together to ensure that AI development is guided by ethical principles and a commitment to human welfare, we can harness the potential of artificial intelligence while mitigating its risks.`,
  },
  {
    id: '2',
    title: 'Climate Change and Global Warming',
    author: 'Science Today',
    sourceType: 'sample',
    fileType: 'text',
    category: 'article',
    preview: 'The Earth\'s climate is changing at an unprecedented rate. Scientists worldwide are warning...',
    content: `The Earth's climate is changing at an unprecedented rate, driven largely by human activities. Since the Industrial Revolution, the concentration of carbon dioxide in the atmosphere has increased by more than 40%, leading to a rise in global temperatures and significant changes in weather patterns.

The evidence for climate change is overwhelming and multifaceted. We observe melting polar ice caps, rising sea levels, more frequent extreme weather events, and shifting ecosystems. Temperature records consistently show that recent decades have been the warmest on record. These changes are not natural variations—they represent a fundamental alteration of our planet's climate system.

The primary cause of modern climate change is the emission of greenhouse gases, particularly carbon dioxide, methane, and nitrous oxide. These gases trap heat in the atmosphere, creating a "greenhouse effect" that warms the planet. The largest source of these emissions is the burning of fossil fuels for energy production, transportation, and industrial processes.

The consequences of climate change are far-reaching and potentially catastrophic. Rising sea levels threaten coastal cities and island nations. More intense hurricanes and storms put lives and property at risk. Changing precipitation patterns affect agriculture and water availability. Many species face extinction as their habitats shift or disappear entirely.

Addressing climate change requires urgent action at multiple levels. We need to transition to renewable energy sources, improve energy efficiency, protect forests and natural carbon sinks, and adapt to the changes that are already underway. International cooperation, technological innovation, and changes in individual behavior will all be necessary to mitigate the worst effects of climate change.`,
  },
  {
    id: '3',
    title: 'The Psychology of Learning',
    author: 'Education Review',
    sourceType: 'sample',
    fileType: 'text',
    category: 'article',
    preview: 'How do we learn most effectively? Recent research in cognitive psychology sheds light...',
    content: `How do we learn most effectively? Recent research in cognitive psychology and neuroscience has shed light on the mechanisms of learning and memory, revealing insights that can help us become better learners.

One of the most important discoveries is the concept of "spaced repetition." When we encounter information multiple times, with intervals between exposures, we form stronger and more durable memories. This principle, known as the spacing effect, has been validated in countless studies. It explains why cramming the night before an exam is ineffective—the information is quickly forgotten because it hasn't been reinforced through repeated exposure over time.

Another key principle is "active recall." Simply re-reading material is a passive form of learning with limited effectiveness. Instead, actively trying to retrieve information from memory—through practice tests, flashcards, or teaching the material to others—leads to much stronger learning. This is why the process of testing ourselves is so valuable.

The concept of "elaboration" is also crucial. When we connect new information to existing knowledge, think about its implications, and consider examples and analogies, we create richer and more meaningful representations in memory. Deep processing leads to better retention and understanding compared to surface-level engagement with material.

Furthermore, different individuals have different learning styles and preferences. Some people are visual learners, others prefer auditory or kinesthetic approaches. Effective learning often involves tailoring study strategies to match individual strengths while also challenging oneself to use less preferred modalities.

Sleep plays a critical role in learning and memory consolidation. During sleep, the brain processes and strengthens memories formed during waking hours. Adequate sleep is essential for optimal cognitive function and learning.

By understanding these principles of learning, we can study more effectively, teach more successfully, and design better educational systems.`,
  },
];

export const mockVocabulary: WordEntry[] = [
  {
    id: '1',
    word: 'unprecedented',
    pronunciation: '/ʌnˈpres.ɪ.dent.əd/',
    definition: 'Never done or known before; having no precedent',
    examples: [
      'The pandemic caused unprecedented disruption to global economies.',
      'Scientists observed unprecedented warming in the Arctic region.',
    ],
    difficulty: 'advanced',
    addedAt: new Date('2024-01-15'),
  },
  {
    id: '2',
    word: 'mitigate',
    pronunciation: '/ˈmɪt.ɪ.ɡeɪt/',
    definition: 'To make something less severe or serious',
    examples: [
      'We can mitigate the effects of climate change through renewable energy.',
      'The company took steps to mitigate risks.',
    ],
    difficulty: 'advanced',
    addedAt: new Date('2024-01-14'),
  },
  {
    id: '3',
    word: 'algorithm',
    pronunciation: '/ˈæl.ɡə.rɪ.ðəm/',
    definition: 'A step-by-step procedure for solving a problem or accomplishing a task',
    examples: [
      'Machine learning algorithms can process vast amounts of data.',
      'Search engines use sophisticated algorithms to rank websites.',
    ],
    difficulty: 'intermediate',
    addedAt: new Date('2024-01-13'),
  },
  {
    id: '4',
    word: 'nuance',
    pronunciation: '/ˈnuː.ɑːns/',
    definition: 'A subtle difference or distinction in meaning, color, or expression',
    examples: [
      'The speaker captured the nuance of the political situation.',
      'There are many nuances to consider in this debate.',
    ],
    difficulty: 'intermediate',
    addedAt: new Date('2024-01-12'),
  },
  {
    id: '5',
    word: 'robust',
    pronunciation: '/roʊˈbʌst/',
    definition: 'Strong and healthy; strong enough to withstand stress or damage',
    examples: [
      'The company built a robust infrastructure to support growth.',
      'The system proved robust against various attacks.',
    ],
    difficulty: 'intermediate',
    addedAt: new Date('2024-01-11'),
  },
];
