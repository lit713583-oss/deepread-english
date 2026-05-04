import { useState } from 'react';
import { storage } from '../lib/storage';
import type { AiProvider, AiSettings, Settings as ReaderSettings } from '../types';

const providerOptions: Array<{ value: AiProvider; label: string }> = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'glm', label: 'GLM' },
  { value: 'custom', label: 'Custom OpenAI-Compatible' },
];

export function Settings() {
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(() => storage.getReaderSettings());
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => storage.getAiSettings());
  const [savedSuccess, setSavedSuccess] = useState(false);

  const showSavedMessage = () => {
    setSavedSuccess(true);
    window.setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleSave = () => {
    storage.saveAiSettings(aiSettings);
    storage.saveReaderSettings(readerSettings);
    window.dispatchEvent(new Event('deepread:settings-saved'));
    showSavedMessage();
  };

  const handleClearAiSettings = () => {
    if (!window.confirm('确定清除 AI Provider 设置和本地 API Key 吗？')) {
      return;
    }

    storage.clearAiSettings();
    setAiSettings(storage.getDefaultAiSettings('openai'));
    showSavedMessage();
  };

  const handleProviderChange = (provider: AiProvider) => {
    const defaults = storage.getDefaultAiSettings(provider);

    setAiSettings((currentSettings) => ({
      ...defaults,
      apiKey: currentSettings.apiKey,
    }));
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            ⚙️ Settings
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Customize your learning experience
          </p>
        </div>

        {savedSuccess && (
          <div className="bg-green-100 dark:bg-green-900 border border-green-400 dark:border-green-700 text-green-800 dark:text-green-200 px-4 py-3 rounded-lg">
            设置已保存
          </div>
        )}

        <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            🔑 AI Provider
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Provider
              </label>
              <select
                value={aiSettings.provider}
                onChange={(event) => handleProviderChange(event.target.value as AiProvider)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {providerOptions.map((providerOption) => (
                  <option key={providerOption.value} value={providerOption.value}>
                    {providerOption.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                API Key
              </label>
              <input
                type="password"
                value={aiSettings.apiKey}
                onChange={(event) =>
                  setAiSettings((currentSettings) => ({
                    ...currentSettings,
                    apiKey: event.target.value,
                  }))
                }
                placeholder="Enter your provider API key"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Base URL
              </label>
              <input
                type="url"
                value={aiSettings.baseUrl}
                onChange={(event) =>
                  setAiSettings((currentSettings) => ({
                    ...currentSettings,
                    baseUrl: event.target.value,
                  }))
                }
                placeholder="https://api.example.com/v1"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Model
              </label>
              <input
                type="text"
                value={aiSettings.model}
                onChange={(event) =>
                  setAiSettings((currentSettings) => ({
                    ...currentSettings,
                    model: event.target.value,
                  }))
                }
                placeholder="Model name"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <input
              type="hidden"
              value={aiSettings.provider}
              readOnly
            />
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleSave}
                className="flex-1 px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium"
              >
                💾 Save Settings
              </button>
              <button
                type="button"
                onClick={handleClearAiSettings}
                className="flex-1 px-4 py-2 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-800 transition-colors font-medium"
              >
                🗑️ Clear
              </button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              BYOK local MVP: your provider settings are stored only in this browser and used with OpenAI-compatible chat completions.
            </p>
          </div>
        </section>

        <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
            Display Settings
          </h3>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Font Size
            </label>
            <div className="flex gap-4">
              {(['small', 'medium', 'large'] as const).map((size) => (
                <label key={size} className="flex items-center">
                  <input
                    type="radio"
                    name="fontSize"
                    value={size}
                    checked={readerSettings.fontSize === size}
                    onChange={(event) =>
                      setReaderSettings((currentSettings) => ({
                        ...currentSettings,
                        fontSize: event.target.value as ReaderSettings['fontSize'],
                      }))
                    }
                    className="w-4 h-4 text-blue-600 dark:text-blue-400 cursor-pointer"
                  />
                  <span className="ml-2 text-gray-700 dark:text-gray-300 capitalize">
                    {size}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Line Height
            </label>
            <div className="flex gap-4">
              {(['comfortable', 'spacious'] as const).map((lineHeightOption) => (
                <label key={lineHeightOption} className="flex items-center">
                  <input
                    type="radio"
                    name="lineHeight"
                    value={lineHeightOption}
                    checked={readerSettings.lineHeight === lineHeightOption}
                    onChange={(event) =>
                      setReaderSettings((currentSettings) => ({
                        ...currentSettings,
                        lineHeight: event.target.value as ReaderSettings['lineHeight'],
                      }))
                    }
                    className="w-4 h-4 text-blue-600 dark:text-blue-400 cursor-pointer"
                  />
                  <span className="ml-2 text-gray-700 dark:text-gray-300 capitalize">
                    {lineHeightOption}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Theme
            </label>
            <div className="flex gap-4">
              {(['light', 'dark', 'auto'] as const).map((themeOption) => (
                <label key={themeOption} className="flex items-center">
                  <input
                    type="radio"
                    name="theme"
                    value={themeOption}
                    checked={readerSettings.theme === themeOption}
                    onChange={(event) =>
                      setReaderSettings((currentSettings) => ({
                        ...currentSettings,
                        theme: event.target.value as ReaderSettings['theme'],
                      }))
                    }
                    className="w-4 h-4 text-blue-600 dark:text-blue-400 cursor-pointer"
                  />
                  <span className="ml-2 text-gray-700 dark:text-gray-300 capitalize">
                    {themeOption === 'auto' ? 'System' : themeOption}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Translation Mode
            </label>
            <div className="flex gap-4 mb-6">
              {(['ai', 'local'] as const).map((mode) => (
                <label key={mode} className="flex items-center">
                  <input
                    type="radio"
                    name="translationMode"
                    value={mode}
                    checked={readerSettings.translationMode === mode}
                    onChange={(event) =>
                      setReaderSettings((currentSettings) => ({
                        ...currentSettings,
                        translationMode: event.target.value as ReaderSettings['translationMode'],
                      }))
                    }
                    className="w-4 h-4 text-blue-600 dark:text-blue-400 cursor-pointer"
                  />
                  <span className="ml-2 text-gray-700 dark:text-gray-300 uppercase">
                    {mode}
                  </span>
                </label>
              ))}
            </div>

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Words per Vocabulary Page: {readerSettings.wordsPerPage}
            </label>
            <input
              type="range"
              min="5"
              max="50"
              step="5"
              value={readerSettings.wordsPerPage}
              onChange={(event) =>
                setReaderSettings((currentSettings) => ({
                  ...currentSettings,
                  wordsPerPage: Number.parseInt(event.target.value, 10),
                }))
              }
              className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-400"
            />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
              <span>5</span>
              <span>50</span>
            </div>
          </div>
        </section>

        <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
            Learning Preferences
          </h3>

          <div className="space-y-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="w-4 h-4 text-blue-600 dark:text-blue-400 rounded cursor-pointer mt-1"
              />
              <div>
                <p className="text-gray-900 dark:text-white font-medium">
                  Show Pronunciation
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Display phonetic pronunciation for vocabulary words
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="w-4 h-4 text-blue-600 dark:text-blue-400 rounded cursor-pointer mt-1"
              />
              <div>
                <p className="text-gray-900 dark:text-white font-medium">
                  Highlight New Words
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Automatically highlight vocabulary words in articles
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked={false}
                className="w-4 h-4 text-blue-600 dark:text-blue-400 rounded cursor-pointer mt-1"
              />
              <div>
                <p className="text-gray-900 dark:text-white font-medium">
                  Daily Reminders
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Send notifications for daily practice
                </p>
              </div>
            </label>
          </div>
        </section>

        <section className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            About
          </h3>

          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <div className="flex justify-between">
              <span>Version</span>
              <span>1.0.0 Beta</span>
            </div>
            <div className="flex justify-between">
              <span>Last Updated</span>
              <span>May 4, 2026</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
