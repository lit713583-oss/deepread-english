import { useState } from 'react';
import { PageHeader, PageShell } from '../components/PageLayout';
import { storage } from '../lib/storage';
import { syncLegacyFieldsFromPurposeDepth } from '../lib/readingModeCompat';
import { APP_LAST_UPDATED, APP_VERSION } from '../lib/version';
import type { AiProvider, AiSettings, AnalysisPurpose, OutputDepth, Settings as ReaderSettings } from '../types';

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
    <PageShell narrow>
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Customize your learning experience"
      />

        {savedSuccess && (
          <div className="message-success">
            设置已保存
          </div>
        )}

        <section className="surface-card">
          <h3 className="section-title mb-4">
            🔑 AI Provider
          </h3>
          <div className="space-y-3">
            <div>
              <label className="form-label">
                Provider
              </label>
              <select
                value={aiSettings.provider}
                onChange={(event) => handleProviderChange(event.target.value as AiProvider)}
                className="form-control"
              >
                {providerOptions.map((providerOption) => (
                  <option key={providerOption.value} value={providerOption.value}>
                    {providerOption.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">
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
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">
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
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">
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
                className="form-control"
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
                className="btn-primary flex-1"
              >
                💾 Save Settings
              </button>
              <button
                type="button"
                onClick={handleClearAiSettings}
                className="btn-danger flex-1"
              >
                🗑️ Clear
              </button>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              BYOK local MVP: your provider settings are stored only in this browser and used with OpenAI-compatible chat completions.
            </p>
          </div>
        </section>

        <section className="surface-card">
          <h3 className="section-title mb-6">
            Display Settings
          </h3>

          <div className="mb-6">
            <label className="form-label">
              Font Size
            </label>
            <div className="flex gap-4">
              {(['small', 'medium', 'large', 'extraLarge'] as const).map((size) => (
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
                  <span className="ml-2 text-slate-700 dark:text-slate-300 capitalize">
                    {size === 'extraLarge' ? 'Extra Large' : size}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="form-label">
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
                  <span className="ml-2 text-slate-700 dark:text-slate-300 capitalize">
                    {lineHeightOption}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="form-label">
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
                  <span className="ml-2 text-slate-700 dark:text-slate-300 capitalize">
                    {themeOption === 'auto' ? 'System' : themeOption}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="form-label">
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
                  <span className="ml-2 text-slate-700 dark:text-slate-300 uppercase">
                    {mode}
                  </span>
                </label>
              ))}
            </div>

            <label className="form-label">
              分析目的（Analysis Purpose）
            </label>
            <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
              决定下一次 AI 精读的重点方向；与旧版 Close Reading Mode 字段同步。
            </p>
            <select
              value={readerSettings.analysisPurpose}
              onChange={(event) => {
                const purpose = event.target.value as AnalysisPurpose;
                setReaderSettings((currentSettings) => {
                  const merged: ReaderSettings = {
                    ...currentSettings,
                    analysisPurpose: purpose,
                    ...syncLegacyFieldsFromPurposeDepth(purpose, currentSettings.outputDepth),
                  };
                  return merged;
                });
              }}
              className="form-control mb-6"
            >
              <option value="comprehension">精读理解</option>
              <option value="grammar">长难句语法</option>
              <option value="ielts_reading">雅思阅读</option>
              <option value="writing_transfer">写作迁移</option>
              <option value="ielts_reading_writing_coach">雅思读写迁移</option>
              <option value="custom_note">自定义讲义</option>
            </select>

            <label className="form-label">
              输出深度（Output Depth）
            </label>
            <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
              控制输出长度与颗粒度；与旧版 Detail Level 字段同步。
            </p>
            <select
              value={readerSettings.outputDepth}
              onChange={(event) => {
                const depth = event.target.value as OutputDepth;
                setReaderSettings((currentSettings) => {
                  const merged: ReaderSettings = {
                    ...currentSettings,
                    outputDepth: depth,
                    ...syncLegacyFieldsFromPurposeDepth(currentSettings.analysisPurpose, depth),
                  };
                  return merged;
                });
              }}
              className="form-control mb-6"
            >
              <option value="quick">快速</option>
              <option value="standard">标准</option>
              <option value="deep">深入</option>
              <option value="full">完整（token 更高）</option>
            </select>
            {readerSettings.outputDepth === 'full' && (
              <p className="-mt-4 mb-6 text-sm text-amber-700 dark:text-amber-300">
                「完整」深度会鼓励模型输出更长内容，可能明显增加 token 消耗。
              </p>
            )}
            <label className="form-label">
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

        <section className="surface-card">
          <h3 className="section-title mb-6">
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
                <p className="text-slate-900 dark:text-slate-50 font-medium">
                  Show Pronunciation
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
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
                <p className="text-slate-900 dark:text-slate-50 font-medium">
                  Highlight New Words
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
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
                <p className="text-slate-900 dark:text-slate-50 font-medium">
                  Daily Reminders
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Send notifications for daily practice
                </p>
              </div>
            </label>
          </div>
        </section>

        <section className="surface-card">
          <h3 className="section-title mb-4">
            About
          </h3>

          <div className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Version</span>
              <span className="font-mono text-slate-800 dark:text-slate-100">{APP_VERSION}</span>
            </div>
            <div className="flex justify-between">
              <span>Last Updated</span>
              <span className="font-mono text-slate-800 dark:text-slate-100">{APP_LAST_UPDATED}</span>
            </div>
          </div>
        </section>
    </PageShell>
  );
}
