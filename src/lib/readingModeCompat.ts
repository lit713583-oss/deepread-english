import type { AnalysisPurpose, CloseReadingDetailLevel, CloseReadingMode, OutputDepth, Settings } from '../types';

export function legacyModeToAnalysisPurpose(mode?: CloseReadingMode | string | null): AnalysisPurpose {
  if (mode === 'deep_sentence') {
    return 'grammar';
  }
  if (mode === 'ielts_reading') {
    return 'ielts_reading';
  }
  if (mode === 'writing_transfer') {
    return 'writing_transfer';
  }
  if (mode === 'ielts_reading_writing_coach') {
    return 'ielts_reading_writing_coach';
  }
  return 'comprehension';
}

export function analysisPurposeToLegacyMode(purpose: AnalysisPurpose): CloseReadingMode {
  if (purpose === 'grammar') {
    return 'deep_sentence';
  }
  if (purpose === 'ielts_reading') {
    return 'ielts_reading';
  }
  if (purpose === 'writing_transfer') {
    return 'writing_transfer';
  }
  if (purpose === 'ielts_reading_writing_coach') {
    return 'ielts_reading_writing_coach';
  }
  return 'close_reading';
}

export function legacyDetailLevelToOutputDepth(level?: CloseReadingDetailLevel | string | null): OutputDepth {
  if (level === 'concise') {
    return 'quick';
  }
  if (level === 'standard') {
    return 'standard';
  }
  if (level === 'exam') {
    return 'full';
  }
  return 'deep';
}

export function outputDepthToLegacyDetailLevel(depth: OutputDepth): CloseReadingDetailLevel {
  if (depth === 'quick') {
    return 'concise';
  }
  if (depth === 'standard') {
    return 'standard';
  }
  if (depth === 'full' || depth === 'stepwise') {
    return 'exam';
  }
  return 'detailed';
}

export function resolveReaderPurposeDepth(settings: Settings): { purpose: AnalysisPurpose; depth: OutputDepth } {
  const purpose =
    settings.analysisPurpose === 'comprehension' ||
    settings.analysisPurpose === 'grammar' ||
    settings.analysisPurpose === 'ielts_reading' ||
    settings.analysisPurpose === 'writing_transfer' ||
    settings.analysisPurpose === 'ielts_reading_writing_coach' ||
    settings.analysisPurpose === 'custom_note'
      ? settings.analysisPurpose
      : legacyModeToAnalysisPurpose(settings.closeReadingMode);

  const depth =
    settings.outputDepth === 'quick' ||
    settings.outputDepth === 'standard' ||
    settings.outputDepth === 'deep' ||
    settings.outputDepth === 'full' ||
    settings.outputDepth === 'stepwise'
      ? settings.outputDepth
      : legacyDetailLevelToOutputDepth(settings.closeReadingDetailLevel);

  return { purpose, depth };
}

export function syncLegacyFieldsFromPurposeDepth(
  purpose: AnalysisPurpose,
  depth: OutputDepth,
): Pick<Settings, 'closeReadingMode' | 'closeReadingDetailLevel'> {
  return {
    closeReadingMode: analysisPurposeToLegacyMode(purpose),
    closeReadingDetailLevel: outputDepthToLegacyDetailLevel(depth),
  };
}
