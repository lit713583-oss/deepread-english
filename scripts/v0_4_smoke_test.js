/**
 * v0.4.x 轻量冒烟：检查关键文件、npm scripts、文档与版本号（无浏览器、无额外依赖）。
 */

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function readUtf8(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

function mustExist(rel) {
  const path = join(root, rel);
  if (!existsSync(path)) {
    throw new Error(`Missing file: ${rel}`);
  }
}

function mustInclude(rel, needle) {
  const text = readUtf8(rel);
  if (!text.includes(needle)) {
    throw new Error(`Expected "${needle}" in ${rel}`);
  }
}

const coreFiles = [
  'src/App.tsx',
  'src/lib/storage.ts',
  'src/lib/dictionary/types.ts',
  'src/lib/dictionary/lookup.ts',
  'src/lib/dictionary/importedDictionary.ts',
  'src/lib/dictionary/indexedDbDictionary.ts',
  'src/lib/dictionary/indexedDbEcdictDictionary.ts',
  'src/lib/dictionary/ecdictParser.ts',
  'src/lib/dictionary/formatDictionaryDisplay.ts',
  'src/pages/Reader.tsx',
  'src/pages/ImportArticle.tsx',
  'src/pages/Dashboard.tsx',
  'src/pages/Library.tsx',
  'src/pages/Vocabulary.tsx',
  'src/pages/Settings.tsx',
];

const docsFiles = [
  'docs/QUICK_START.md',
  'docs/READING_INTERFACE_GUIDE.md',
  'docs/COMPLETE_DELIVERY.md',
  'docs/ROADMAP.md',
  'docs/TESTING.md',
  'docs/ALPHA_NOTES.md',
];

try {
  for (const f of coreFiles) {
    mustExist(f);
  }

  for (const f of docsFiles) {
    mustExist(f);
  }

  const pkg = JSON.parse(readUtf8('package.json'));
  if (!pkg.scripts?.lint) {
    throw new Error('package.json scripts.lint missing');
  }

  if (!pkg.scripts?.build) {
    throw new Error('package.json scripts.build missing');
  }

  if (pkg.scripts['v0.4:smoke'] !== 'node scripts/v0_4_smoke_test.js') {
    throw new Error('package.json v0.4:smoke script mismatch');
  }

  mustInclude('src/App.tsx', '/library');
  mustInclude('src/lib/version.ts', 'APP_VERSION');
  mustInclude('src/lib/version.ts', '0.4.2-alpha.15');
  mustInclude('src/lib/localDictionary.ts', 'isValidPhonetic');
  mustInclude('src/lib/localDictionary.ts', 'sanitizePhoneticDisplay');
  mustInclude('src/types/index.ts', 'WordContext');
  mustInclude('src/pages/Reader.tsx', 'speak-sentence');
  mustInclude('src/lib/floatingPosition.ts', 'intersectsAny');
  mustInclude('src/pages/Settings.tsx', 'ECDICT Local Dictionary Engine');
  mustInclude('src/pages/Settings.tsx', 'Custom Small Dictionary Import');
  mustInclude('src/pages/Settings.tsx', '检测到这像是 ECDICT CSV');
  mustInclude('src/pages/Settings.tsx', 'ecdictFileInputRef');
  mustInclude('src/pages/Settings.tsx', 'customDictionaryFileInputRef');
  mustInclude('src/pages/Settings.tsx', 'handleImportEcdictCsv');
  mustInclude('src/pages/Settings.tsx', 'handleImportCustomDictionary');

  // v0.4.2-r4: BOM handling in ecdictParser
  mustInclude('src/lib/dictionary/ecdictParser.ts', 'normalizeCsvHeaderKey');
  // transformHeader is used in PapaParse config with normalizeCsvHeaderKey
  const ecdictParserContent = readUtf8('src/lib/dictionary/ecdictParser.ts');
  if (!ecdictParserContent.includes('transformHeader') || !ecdictParserContent.includes('normalizeCsvHeaderKey')) {
    throw new Error('ecdictParser.ts missing BOM-safe transformHeader');
  }

  // v0.4.2-r4: keyPath guards in indexedDbDictionary
  mustInclude('src/lib/dictionary/indexedDbDictionary.ts', 'validEntries');
  mustInclude('src/lib/dictionary/indexedDbDictionary.ts', 'validAliases');
  mustInclude('src/lib/dictionary/indexedDbDictionary.ts', 'normalizedAlias');
  mustInclude('src/lib/dictionary/indexedDbDictionary.ts', 'normalizedWord');

  mustInclude('src/pages/Reader.tsx', '本地查词');
  mustInclude('src/pages/Reader.tsx', 'reader-sticky-header');
  mustInclude('src/pages/Reader.tsx', 'LocalDictionaryContent');
  mustInclude('src/pages/Reader.tsx', 'AiContextContent');
  mustInclude('src/pages/Reader.tsx', 'reader-term-popover-tab');
  mustInclude('src/pages/Reader.tsx', 'handleGenerateAiForPopover');
  // v0.4.2-r8: speech module + popover anchoring
  mustInclude('src/lib/speech.ts', 'isSpeechSupported');
  mustInclude('src/lib/speech.ts', 'speakWord');
  mustInclude('src/lib/speech.ts', 'speakWithPhoneticOptimization');
  mustInclude('src/lib/speech.ts', 'stopSpeech');
  mustInclude('src/pages/Reader.tsx', 'handleSpeakWord');
  mustInclude('src/pages/Reader.tsx', 'autoPronouncedRef');
  mustInclude('src/pages/Reader.tsx', 'playWordPronunciation');
  mustInclude('src/pages/VocabularyDetail.tsx', 'playWordPronunciation');
  mustInclude('src/types/index.ts', 'autoPronounceOnLookup');
  mustInclude('src/types/index.ts', 'speechVoiceLang');
  mustInclude('src/pages/Settings.tsx', 'autoPronounceOnLookup');
  mustInclude('src/lib/storage.ts', 'autoPronounceOnLookup');
  // v0.4.2-r6: async ECDICT lookup path
  mustInclude('src/lib/localDictionary.ts', 'lookupLocalTermDetailedAsync');
  mustInclude('src/lib/localDictionary.ts', 'getVocabularyPatchFromLocalDictionaryAsync');
  // v0.4.2-r6: Reader auto-open on term selection
  mustInclude('src/pages/Reader.tsx', 'lastAutoLookupKeyRef');
  // v0.4.2-r6: Vocabulary source type tracking
  mustInclude('src/types/index.ts', 'sourceType');
  mustInclude('src/types/index.ts', 'dictionaryProvider');
  mustInclude('src/pages/Vocabulary.tsx', 'renderSourceBadge');

  mustInclude('src/pages/Reader.tsx', 'deepread.dictionaryPopoverPrefs');
  mustInclude('src/pages/Reader.tsx', 'data-reader-article-heading');
  mustInclude('src/components/Layout.tsx', 'data-app-topbar');
  mustInclude('src/lib/dictionary/lookup.ts', 'generateLemmaCandidates');
  mustInclude('src/lib/dictionary/lookup.ts', "studies: 'study'");
  mustInclude('src/lib/dictionary/lookup.ts', "'species'");
  mustInclude('src/lib/dictionary/providers.ts', 'indexedDbEcdictDictionaryProvider');

  // v0.4.2-r10: dock positioning decoupled from popover
  mustInclude('src/lib/floatingPosition.ts', 'resolveDockPosition');
  mustInclude('src/pages/Reader.tsx', 'resolveDockPosition');
  mustInclude('src/pages/Reader.tsx', 'sentenceRects');
  // v0.4.2-r10: popover local tab UI restructured
  mustInclude('src/lib/dictionary/formatDictionaryDisplay.ts', 'splitDictionaryLines');
  mustInclude('src/pages/Reader.tsx', 'dictionary-lookup-hero');
  // v0.4.2-r10: multiple contexts display
  mustInclude('src/pages/VocabularyDetail.tsx', 'AiContextSwitcher');
  mustInclude('src/pages/VocabularyDetail.tsx', 'contexts');
  // v0.4.2-r10: context merge fix
  mustInclude('src/lib/storage.ts', 'sourceSentenceId');
  mustInclude('src/pages/Reader.tsx', 'sourceSentenceId: activeSentence.id');

  // v0.4.2-r11: hard non-overlap positioning
  mustInclude('src/lib/floatingPosition.ts', 'intersectsAny');
  mustInclude('src/lib/floatingPosition.ts', 'anchorPadded');
  // v0.4.2-r11: dictionary text cleaning functions → r12-safe moved to shared module
  mustInclude('src/lib/dictionary/formatDictionaryDisplay.ts', 'cleanLiteralNewlines');
  mustInclude('src/lib/dictionary/formatDictionaryDisplay.ts', 'normalizeDefinitionLines');
  mustInclude('src/lib/dictionary/formatDictionaryDisplay.ts', 'getPrimaryMeaningCn');
  mustInclude('src/lib/dictionary/ecdictParser.ts', 'cleanLiteralNewlines');
  // v0.4.2-r11: vocabulary detail compact subheader
  mustInclude('src/pages/VocabularyDetail.tsx', 'vocab-detail-subheader');
  mustInclude('src/pages/VocabularyDetail.tsx', 'vocab-detail-grid');
  mustInclude('src/pages/VocabularyDetail.tsx', 'showBoth');
  // v0.4.2-r11: vocabulary detail grid layout CSS
  mustInclude('src/index.css', 'vocab-detail-grid');
  mustInclude('src/index.css', 'vocab-detail-subheader');

  console.log('v0.4 smoke: OK');
} catch (err) {
  console.error(err);
  process.exit(1);
}
