import type { DictionaryProvider } from './types';
import { importedDictionaryProvider } from './importedDictionary';
import { indexedDbEcdictDictionaryProvider } from './indexedDbEcdictDictionary';
import { localBuiltInDictionaryProvider } from './localBuiltInDictionary';

export const optionalOnlineDictionaryProvider: DictionaryProvider = {
  id: 'optionalOnlineProvider',
  name: 'Optional online dictionary provider',
  type: 'online',
  lookup: async () => null,
  lookupSync: () => null,
  getAttribution: () => 'Online dictionary provider placeholder is disabled.',
  isEnabled: () => false,
};

export function getDictionaryProviders(): DictionaryProvider[] {
  return [
    importedDictionaryProvider,
    indexedDbEcdictDictionaryProvider,
    localBuiltInDictionaryProvider,
    optionalOnlineDictionaryProvider,
  ];
}
