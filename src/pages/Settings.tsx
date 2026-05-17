import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Database,
  Info,
  KeyRound,
  Palette,
  Settings as SettingsIcon,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '../components/Button';
import { PageHeader, PageShell } from '../components/PageLayout';
import {
  clearImportedDictionary,
  importLocalDictionaryCsv,
  importLocalDictionaryJson,
  readImportedDictionary,
} from '../lib/dictionary/importedDictionary';
import { getDictionaryMeta, clearIndexedDictionary } from '../lib/dictionary/indexedDbDictionary';
import { persistReaderDisplayPreferences } from '../lib/displaySettings';
import { storage } from '../lib/storage';
import { syncLegacyFieldsFromPurposeDepth } from '../lib/readingModeCompat';
import { APP_LAST_UPDATED, APP_VERSION } from '../lib/version';
import type {
  AiProvider,
  AiSettings,
  AnalysisPurpose,
  GlobalFontSize,
  InterfaceDensity,
  OutputDepth,
  PageMarginPreset,
  Settings as ReaderSettings,
} from '../types';

const providerOptions: Array<{ value: AiProvider; label: string }> = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'glm', label: 'GLM' },
  { value: 'custom', label: 'Custom OpenAI-Compatible' },
];

const globalFontLabels: Array<{ value: GlobalFontSize; label: string }> = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
  { value: 'extraLarge', label: 'Extra Large' },
];

const densityLabels: Array<{ value: InterfaceDensity; label: string }> = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' },
  { value: 'spacious', label: 'Spacious' },
];

const pageMarginLabels: Array<{ value: PageMarginPreset; label: string }> = [
  { value: 'narrow', label: 'Narrow' },
  { value: 'normal', label: 'Normal' },
  { value: 'wide', label: 'Wide' },
];

function applyDisplayAndReading(next: ReaderSettings) {
  persistReaderDisplayPreferences(next);
}

export function Settings() {
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(() => storage.getReaderSettings());
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => storage.getAiSettings());
  const [aiSavedFlash, setAiSavedFlash] = useState(false);
  const [autoSavedFlash, setAutoSavedFlash] = useState(false);

  // ── Custom Small Dictionary Import (completely isolated from ECDICT) ──
  const [customDictionaryMessage, setCustomDictionaryMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [importedDictionaryCount, setImportedDictionaryCount] = useState(() => readImportedDictionary().length);
  const customDictionaryFileInputRef = useRef<HTMLInputElement | null>(null);

  // ── ECDICT Local Dictionary Engine (completely isolated from Custom) ──
  const [ecdictMeta, setEcdictMeta] = useState<Awaited<ReturnType<typeof getDictionaryMeta>> | null>(null);
  const [ecdictProgress, setEcdictProgress] = useState<{ current: number; total: number } | null>(null);
  const [isEcdictImporting, setIsEcdictImporting] = useState(false);
  const [ecdictImportMessage, setEcdictImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [ecdictCorruptedWarning, setEcdictCorruptedWarning] = useState<string | null>(null);
  const ecdictFileInputRef = useRef<HTMLInputElement | null>(null);

  const autoSaveTimerRef = useRef<number | null>(null);

  const flashAutoSaved = useCallback(() => {
    setAutoSavedFlash(true);
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      setAutoSavedFlash(false);
      autoSaveTimerRef.current = null;
    }, 1600);
  }, []);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const commitReaderSettings = useCallback(
    (next: ReaderSettings) => {
      applyDisplayAndReading(next);
      setReaderSettings(storage.getReaderSettings());
      flashAutoSaved();
    },
    [flashAutoSaved],
  );

  const patchReaderSettings = useCallback(
    (patch: Partial<ReaderSettings>) => {
      commitReaderSettings({ ...readerSettings, ...patch });
    },
    [commitReaderSettings, readerSettings],
  );

  const handleSaveAi = () => {
    storage.saveAiSettings(aiSettings);
    window.dispatchEvent(new Event('deepread:settings-saved'));
    setAiSavedFlash(true);
    window.setTimeout(() => setAiSavedFlash(false), 2800);
  };

  const handleClearAiSettings = () => {
    if (!window.confirm('确定清除 AI Provider 配置与本地保存的 API Key 吗？')) {
      return;
    }
    storage.clearAiSettings();
    setAiSettings(storage.getDefaultAiSettings('openai'));
    window.dispatchEvent(new Event('deepread:settings-saved'));
    setAiSavedFlash(true);
    window.setTimeout(() => setAiSavedFlash(false), 2800);
  };

  const handleProviderChange = (provider: AiProvider) => {
    const defaults = storage.getDefaultAiSettings(provider);
    setAiSettings((currentSettings) => ({
      ...defaults,
      apiKey: currentSettings.apiKey,
    }));
  };

  // ── Custom Small Dictionary Import handlers ──

  const handleImportCustomDictionary = async (file: File | undefined) => {
    if (!file) return;

    try {
      const text = await file.text();
      const isCsv = file.name.toLowerCase().endsWith('.csv') || file.type.includes('csv');

      // ECDICT CSV guard — only for Custom Small Dictionary Import
      if (isCsv) {
        const firstLine = text.split('\n')[0].toLowerCase();
        const ecdictHeaders = ['word', 'phonetic', 'definition', 'translation', 'pos', 'collins', 'oxford', 'tag', 'bnc', 'frq', 'exchange'];
        const hasEcdictHeaders = ecdictHeaders.filter(h => firstLine.includes(h)).length >= 5;

        if (hasEcdictHeaders) {
          setCustomDictionaryMessage({
            type: 'error',
            text: '检测到这像是 ECDICT CSV。请使用上方「ECDICT Local Dictionary Engine」导入，不要用普通词库导入。',
          });
          return;
        }
      }

      const result = isCsv ? importLocalDictionaryCsv(text) : importLocalDictionaryJson(text);
      setImportedDictionaryCount(result.entries.length);
      const skipped = result.skipped ? `，跳过 ${result.skipped} 条` : '';
      const warning = result.errors.length ? `。前几条错误：${result.errors.slice(0, 3).join('；')}` : '';
      setCustomDictionaryMessage({
        type: result.imported > 0 ? 'success' : 'error',
        text: result.imported > 0 ? `已导入 ${result.imported} 条词典记录${skipped}${warning}` : `未导入词条：${result.errors.join('；') || '文件为空或格式不支持'}`,
      });
    } catch {
      setCustomDictionaryMessage({ type: 'error', text: '词典导入失败：无法读取或解析文件。' });
    } finally {
      if (customDictionaryFileInputRef.current) {
        customDictionaryFileInputRef.current.value = '';
      }
    }
  };

  const handleClearImportedDictionary = () => {
    if (!window.confirm('确定清空用户导入词库吗？内置词库不会受影响。')) return;
    clearImportedDictionary();
    setImportedDictionaryCount(0);
    setCustomDictionaryMessage({ type: 'success', text: '已清空用户导入词库。' });
  };

  // ── ECDICT Local Dictionary Engine handlers ──

  useEffect(() => {
    void getDictionaryMeta().then(setEcdictMeta);
  }, []);

  const handleImportEcdictCsv = async (file: File | undefined) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setEcdictImportMessage({ type: 'error', text: 'ECDICT 仅支持 CSV 格式文件。' });
      return;
    }

    try {
      // Validate that headers look like ECDICT CSV (strip BOM first)
      const headerSlice = (await file.slice(0, 2048).text()).replace(/^\uFEFF/, '');
      const firstLine = headerSlice.split('\n')[0].toLowerCase().trim();
      const ecdictFields = ['word', 'translation', 'definition'];
      const missingFields = ecdictFields.filter(f => !firstLine.includes(f));
      if (missingFields.length > 0) {
        setEcdictImportMessage({
          type: 'error',
          text: '这不像原始 ECDICT CSV，请检查文件字段是否包含 word / translation / definition 等。',
        });
        return;
      }

      setIsEcdictImporting(true);
      setEcdictProgress({ current: 0, total: 0 });
      setEcdictImportMessage(null);

      const { importEcdictCsv } = await import('../lib/dictionary/ecdictParser');
      const result = await importEcdictCsv(file, (current, total) => {
        setEcdictProgress({ current, total });
      });

      const meta = await getDictionaryMeta();
      setEcdictMeta(meta);

      // ── ECDICT 成功导入后清空 Custom guard 残留 ──
      setCustomDictionaryMessage(null);

      // ── 成功摘要（始终显示 success 风格） ──
      const totalSkipped = result.skipped + result.corrupted;
      const successText = `ECDICT 导入完成：${result.imported.toLocaleString()} 条词条，${result.aliasesCount.toLocaleString()} 个词形别名，跳过 ${totalSkipped} 条。`;
      setEcdictImportMessage({
        type: 'success',
        text: successText,
      });

      // ── 如果存在 corrupted 行，额外显示 warning 提示 ──
      if (result.corrupted > 0) {
        // We'll show a separate warning message below the success message
        // by setting a separate state for the warning
        setEcdictCorruptedWarning(
          `检测到 ${result.corrupted} 条 #NAME? 词条，可能是 Excel 打开/保存导致的污染，已跳过。建议从 GitHub Raw 重新下载原始 ecdict.csv，不要用 Excel 另存。`
        );
      } else {
        setEcdictCorruptedWarning(null);
      }
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : String(error);
      console.error('ECDICT import error:', error);

      let userMessage = rawMessage;
      // Translate raw IndexedDB keypath errors to readable messages
      if (rawMessage.includes("Failed to execute 'put' on 'IDBObjectStore'") || rawMessage.includes('key path did not yield a value')) {
        userMessage = 'ECDICT 写入 IndexedDB 失败：某条词条缺少 normalizedWord 或 alias 缺少 normalizedAlias。请检查 CSV header 是否为原始 ECDICT 格式（word, phonetic, definition, translation, pos, collins, oxford, tag, bnc, frq, exchange）。';
      }

      setEcdictImportMessage({
        type: 'error',
        text: `ECDICT 导入失败：${userMessage}`,
      });
    } finally {
      setIsEcdictImporting(false);
      setEcdictProgress(null);
      if (ecdictFileInputRef.current) {
        ecdictFileInputRef.current.value = '';
      }
    }
  };

  const handleClearEcdictDictionary = async () => {
    if (!window.confirm('确定清空 ECDICT 本地词典吗？此操作不可恢复，需要重新导入 CSV 文件。')) return;

    try {
      await clearIndexedDictionary();
      setEcdictMeta(null);
      setEcdictImportMessage({ type: 'success', text: '已清空 ECDICT 本地词典。' });
    } catch (error) {
      setEcdictImportMessage({
        type: 'error',
        text: `清空失败：${error instanceof Error ? error.message : String(error)}`,
      });
    }
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="AI Provider 需点击「保存 AI 设置」写入本机；显示、阅读与界面疏密等修改后立即生效并自动持久化。"
        leadingIcon={
          <span className="relative flex h-full w-full items-center justify-center" aria-hidden>
            <SettingsIcon className="h-6 w-6" />
            <SlidersHorizontal className="pointer-events-none absolute bottom-0.5 right-0.5 h-3.5 w-3.5 opacity-55" />
          </span>
        }
      />

      {aiSavedFlash ? <div className="message-success">AI 设置已保存或已清除。</div> : null}

      <div className="space-y-5">
        {/* AI Provider Section */}
        <section className="surface-card w-full space-y-5">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-1 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h2 className="section-title">AI Provider</h2>
                <p className="section-description">Provider、Base URL、Model 与 API Key 放在更窄的阅读宽度内更易扫描。</p>
              </div>

              <div className="max-w-2xl space-y-4">
                <div>
                  <label className="form-label" htmlFor="settings-provider">
                    Provider
                  </label>
                  <select
                    id="settings-provider"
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
                  <label className="form-label" htmlFor="settings-api-key">
                    API Key
                  </label>
                  <input
                    id="settings-api-key"
                    type="password"
                    value={aiSettings.apiKey}
                    onChange={(event) =>
                      setAiSettings((currentSettings) => ({
                        ...currentSettings,
                        apiKey: event.target.value,
                      }))
                    }
                    placeholder="在此粘贴提供商 API Key"
                    className="form-control"
                    autoComplete="off"
                  />
                  <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                    仅保存在本浏览器；不会上传至 DeepRead 服务器。
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="form-label" htmlFor="settings-base-url">
                    Base URL
                  </label>
                  <input
                    id="settings-base-url"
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
                  <label className="form-label" htmlFor="settings-model">
                    Model
                  </label>
                  <input
                    id="settings-model"
                    type="text"
                    value={aiSettings.model}
                    onChange={(event) =>
                      setAiSettings((currentSettings) => ({
                        ...currentSettings,
                        model: event.target.value,
                      }))
                    }
                    placeholder="模型名称"
                    className="form-control"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200/80 pt-5 dark:border-white/10">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button type="button" onClick={handleSaveAi} variant="primary" size="lg" className="sm:flex-1">
                    保存 AI 设置
                  </Button>
                  <Button type="button" onClick={handleClearAiSettings} variant="ghost" className="sm:shrink-0">
                    清除 AI 设置
                  </Button>
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  BYOK：使用与 OpenAI 兼容的 Chat Completions 接口；修改后请点击「保存 AI 设置」才会写入本地。
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Display Section */}
        <section className="surface-card w-full space-y-5">
          <div className="flex items-start gap-3">
            <Palette className="mt-1 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h2 className="section-title">Display</h2>
                <p className="section-description">
                  {autoSavedFlash ? (
                    <span className="font-medium text-emerald-700 dark:text-emerald-300">已保存到本机</span>
                  ) : (
                    <span>自动保存：更改后立即生效并写入本地。</span>
                  )}
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="form-label">Global Font Size（全局 UI 字号）</label>
                  <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                    影响导航、按钮、卡片、表单等整体界面；正文另见下方 Reader Font Size。
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {globalFontLabels.map(({ value, label }) => (
                      <label key={value} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="globalFontSize"
                          value={value}
                          checked={readerSettings.globalFontSize === value}
                          onChange={() => patchReaderSettings({ globalFontSize: value })}
                          className="h-4 w-4 cursor-pointer text-slate-700 dark:text-slate-300"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label">Interface Density（界面疏密）</label>
                  <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">粗略调整卡片内边距与页面区块间距。</p>
                  <div className="flex flex-wrap gap-3">
                    {densityLabels.map(({ value, label }) => (
                      <label key={value} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="interfaceDensity"
                          value={value}
                          checked={readerSettings.interfaceDensity === value}
                          onChange={() => patchReaderSettings({ interfaceDensity: value })}
                          className="h-4 w-4 cursor-pointer text-slate-700 dark:text-slate-300"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label">Reader Font Size（阅读区正文）</label>
                  <div className="flex flex-wrap gap-3">
                    {(['small', 'medium', 'large', 'extraLarge'] as const).map((size) => (
                      <label key={size} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="fontSize"
                          value={size}
                          checked={readerSettings.fontSize === size}
                          onChange={() => patchReaderSettings({ fontSize: size })}
                          className="h-4 w-4 cursor-pointer text-slate-700 dark:text-slate-300"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">
                          {size === 'extraLarge' ? 'Extra Large' : size}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label">Speech（朗读）</label>
                  <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">使用浏览器内置 Web Speech API，不消耗 AI Token。</p>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={readerSettings.autoPronounceOnLookup}
                      onChange={(e) => patchReaderSettings({ autoPronounceOnLookup: e.target.checked })}
                      className="h-4 w-4 cursor-pointer text-slate-700 dark:text-slate-300"
                    />
                    <span className="text-sm text-slate-700 dark:text-slate-300">查词时自动朗读单词</span>
                  </label>
                </div>

                <div>
                  <label className="form-label">Reader Line Height</label>
                  <div className="flex flex-wrap gap-3">
                    {(['comfortable', 'spacious'] as const).map((lineHeightOption) => (
                      <label key={lineHeightOption} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="lineHeight"
                          value={lineHeightOption}
                          checked={readerSettings.lineHeight === lineHeightOption}
                          onChange={() => patchReaderSettings({ lineHeight: lineHeightOption })}
                          className="h-4 w-4 cursor-pointer text-slate-700 dark:text-slate-300"
                        />
                        <span className="text-sm capitalize text-slate-700 dark:text-slate-300">{lineHeightOption}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label">Page Margin（页面左右留白）</label>
                  <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">主要作用于非 Reader 页面与阅读纸宽度留白。</p>
                  <div className="flex flex-wrap gap-3">
                    {pageMarginLabels.map(({ value, label }) => (
                      <label key={value} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="pageMargin"
                          value={value}
                          checked={readerSettings.pageMargin === value}
                          onChange={() => patchReaderSettings({ pageMargin: value })}
                          className="h-4 w-4 cursor-pointer text-slate-700 dark:text-slate-300"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* ECDICT Local Dictionary Engine Section */}
        <section className="surface-card w-full space-y-5">
          <div className="flex items-start gap-3">
            <Database className="mt-1 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h2 className="section-title">ECDICT Local Dictionary Engine</h2>
                <p className="section-description">
                  导入 ECDICT 原始 CSV 到 IndexedDB。适合大型本地词典，不会进入主 bundle，也不会随普通 backup 导出完整词条。
                </p>
              </div>
            </div>
          </div>

          {ecdictImportMessage && (
            <div className={ecdictImportMessage.type === 'success' ? 'message-success' : 'message-error'}>
              {ecdictImportMessage.text}
            </div>
          )}

          {ecdictCorruptedWarning && (
            <div className="message-warning">
              {ecdictCorruptedWarning}
            </div>
          )}

          <div className="space-y-4">
            <p className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-sm leading-6 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
              ECDICT 是开源英汉词典数据（MIT License）。可导入大型 CSV 文件，支持 77 万+ 词条。请保留原始 LICENSE 与 attribution。
              <br />
              <span className="text-xs opacity-70">来源：https://github.com/skywind3000/ECDICT</span>
            </p>

            {ecdictProgress && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                <div className="mb-1 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>导入进度</span>
                  <span>
                    {ecdictProgress.current.toLocaleString()} / {ecdictProgress.total.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{
                      width: `${ecdictProgress.total > 0 ? (ecdictProgress.current / ecdictProgress.total) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                onClick={() => ecdictFileInputRef.current?.click()}
                disabled={isEcdictImporting}
                variant="secondary"
                size="lg"
                className="sm:flex-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isEcdictImporting ? '导入中...' : '导入 ECDICT CSV'}
              </Button>
              <Button
                type="button"
                onClick={handleClearEcdictDictionary}
                disabled={!ecdictMeta || isEcdictImporting}
                variant="ghost"
                className="sm:shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
              >
                清空 ECDICT 词典
              </Button>
            </div>

            <input
              ref={ecdictFileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                void handleImportEcdictCsv(event.target.files?.[0]);
                event.currentTarget.value = '';
              }}
              className="hidden"
            />

            {ecdictMeta && (
              <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                <div className="mb-2.5 flex items-center gap-2 border-b border-slate-200/60 pb-2 dark:border-white/10">
                  <Database className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  <span className="font-semibold text-slate-800 dark:text-slate-100">已导入 ECDICT</span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <div className="text-slate-500 dark:text-slate-400">Source <span className="ml-1 font-medium text-slate-800 dark:text-slate-200">{ecdictMeta.source}</span></div>
                  <div className="text-slate-500 dark:text-slate-400">License <span className="ml-1 font-medium text-slate-800 dark:text-slate-200">{ecdictMeta.license}</span></div>
                  <div className="text-slate-500 dark:text-slate-400">Entries <span className="ml-1 font-medium text-slate-800 dark:text-slate-200">{ecdictMeta.entriesCount.toLocaleString()}</span></div>
                  <div className="text-slate-500 dark:text-slate-400">Aliases <span className="ml-1 font-medium text-slate-800 dark:text-slate-200">{(ecdictMeta as any).aliasesCount?.toLocaleString() || '0'}</span></div>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {(ecdictMeta as any).skippedRows > 0 && (
                    <div className="text-slate-500 dark:text-slate-400">Skipped <span className="ml-1 font-medium text-slate-800 dark:text-slate-200">
                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        {((ecdictMeta as any).skippedRows || 0) + ((ecdictMeta as any).corruptedRows || 0)}
                      </span></div>
                  )}
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {(ecdictMeta as any).corruptedRows > 0 && (
                    <div className="text-slate-500 dark:text-slate-400">Corrupted <span className="ml-1 font-medium text-amber-600 dark:text-amber-400">
                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        {(ecdictMeta as any).corruptedRows.toLocaleString()} 条 #NAME?
                      </span></div>
                  )}
                  <div className="text-slate-500 dark:text-slate-400">Imported <span className="ml-1 font-medium text-slate-800 dark:text-slate-200">{new Date(ecdictMeta.importedAt).toLocaleDateString()}</span></div>
                </div>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {(ecdictMeta as any).corruptedRows > 0 && (
                  <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 dark:border-amber-900/40 dark:bg-amber-950/20">
                    <p className="text-xs text-amber-800 dark:text-amber-200">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      ⚠️ {(ecdictMeta as any).corruptedRows.toLocaleString()} 条 #NAME? 词条（Excel 污染），已跳过。建议从 GitHub Raw 重新下载原始 ecdict.csv，不要用 Excel 打开或另存。
                    </p>
                  </div>
                )}
              </div>
            )}

            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              注意：大型 ECDICT 数据不随普通备份导出，可重新导入 CSV。Reader 本地查词会自动使用 ECDICT 数据。
            </p>
          </div>
        </section>

        {/* Custom Small Dictionary Import Section */}
        <section className="surface-card w-full space-y-5">
          <div className="flex items-start gap-3">
            <Database className="mt-1 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h2 className="section-title">Custom Small Dictionary Import</h2>
                <p className="section-description">
                  用于导入你自己整理的小型 JSON/CSV 词库，不适合 ECDICT 大词典。已导入 {importedDictionaryCount} 条。
                </p>
              </div>
            </div>
          </div>

          {customDictionaryMessage && (
            <div className={customDictionaryMessage.type === 'success' ? 'message-success' : 'message-error'}>
              {customDictionaryMessage.text}
            </div>
          )}

          <div className="space-y-4">
            <p className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-sm leading-6 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
              请仅导入你有权使用的词典数据。JSON 支持对象数组；CSV 支持 word, lemma, phonetic, ipa, partOfSpeech, meaningCn, meaningEn, examples, synonyms, ieltsReplacements, level, tags 等字段。
              <br />
              <span className="text-xs opacity-70">如果你要导入 ECDICT，请使用上方「ECDICT Local Dictionary Engine」。</span>
            </p>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                onClick={() => customDictionaryFileInputRef.current?.click()}
                variant="secondary"
                size="lg"
                className="sm:flex-1"
              >
                导入自定义 JSON / CSV 小词库
              </Button>
              <Button
                type="button"
                onClick={handleClearImportedDictionary}
                disabled={importedDictionaryCount === 0}
                variant="ghost"
                className="sm:shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
              >
                清空导入词库
              </Button>
            </div>

            <input
              ref={customDictionaryFileInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={(event) => {
                void handleImportCustomDictionary(event.target.files?.[0]);
                event.currentTarget.value = '';
              }}
              className="hidden"
            />
          </div>
        </section>
        {/* Reading & AI Section */}
        <section className="surface-card w-full space-y-5">
          <div className="flex items-start gap-3">
            <SlidersHorizontal className="mt-1 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h2 className="section-title">Reading &amp; AI</h2>
                <p className="section-description">
                  {autoSavedFlash ? (
                    <span className="font-medium text-emerald-700 dark:text-emerald-300">已保存到本机</span>
                  ) : (
                    <span>自动保存：影响 Reader 中的翻译、精读与列表分页等。</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="form-label">Translation Mode（翻译 / 查词偏好）</label>
              <div className="flex flex-wrap gap-4">
                {(['ai', 'local'] as const).map((mode) => (
                  <label key={mode} className="inline-flex cursor-pointer items-center gap-2 py-0.5">
                    <input
                      type="radio"
                      name="translationMode"
                      value={mode}
                      checked={readerSettings.translationMode === mode}
                      onChange={() => patchReaderSettings({ translationMode: mode })}
                      className="h-4 w-4 cursor-pointer accent-slate-700 dark:accent-slate-300"
                    />
                    <span className="text-sm text-slate-700 dark:text-slate-300">{mode === 'ai' ? 'AI 在线翻译' : '本地词典查词'}</span>
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">AI：在线模型翻译；Local：本地词典提示（BYOK 仍可用于精读分析）。</p>
            </div>

            <div>
              <label className="form-label" htmlFor="settings-analysis-purpose">
                Analysis Purpose（分析目的）
              </label>
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">决定下一次 AI 精读侧重点；与旧版 Close Reading Mode 字段同步。</p>
              <select
                id="settings-analysis-purpose"
                value={readerSettings.analysisPurpose}
                onChange={(event) => {
                  const purpose = event.target.value as AnalysisPurpose;
                  const next: ReaderSettings = {
                    ...readerSettings,
                    analysisPurpose: purpose,
                    ...syncLegacyFieldsFromPurposeDepth(purpose, readerSettings.outputDepth),
                  };
                  commitReaderSettings(next);
                }}
                className="form-control"
              >
                <option value="comprehension">精读理解</option>
                <option value="grammar">长难句语法</option>
                <option value="ielts_reading">雅思阅读</option>
                <option value="writing_transfer">写作迁移</option>
                <option value="ielts_reading_writing_coach">雅思读写迁移</option>
                <option value="custom_note">自定义讲义</option>
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="settings-output-depth">
                Output Depth（输出深度）
              </label>
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">控制输出长度；与旧版 Detail Level 同步。</p>
              <select
                id="settings-output-depth"
                value={readerSettings.outputDepth}
                onChange={(event) => {
                  const depth = event.target.value as OutputDepth;
                  if (import.meta.env.DEV) {
                    console.log('[OutputDepth Settings change]', {
                      previousDepth: readerSettings.outputDepth,
                      nextDepth: depth,
                    });
                  }
                  const next: ReaderSettings = {
                    ...readerSettings,
                    outputDepth: depth,
                    ...syncLegacyFieldsFromPurposeDepth(readerSettings.analysisPurpose, depth),
                  };
                  commitReaderSettings(next);
                }}
                className="form-control"
              >
                <option value="quick">快速</option>
                <option value="standard">标准</option>
                <option value="deep">深入</option>
                <option value="full">完整（token 更高）</option>
                <option value="stepwise">超深度分步精读（token 最高）</option>
              </select>
              {readerSettings.outputDepth === 'full' ? (
                <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">「完整」深度会鼓励更长输出，token 消耗明显更高。</p>
              ) : readerSettings.outputDepth === 'stepwise' ? (
                <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">「超深度分步精读」会分 4 步独立生成：句子主干 → 意群+核心意思+语法 → 雅思阅读+同义替换 → 写作迁移+仿写。每个模块独立请求，token 消耗最高，生成时间较长。</p>
              ) : null}
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-slate-800 dark:border-slate-600 dark:text-slate-200"
                  checked={readerSettings.closeReadingDefaultCollapsed}
                  onChange={(event) => patchReaderSettings({ closeReadingDefaultCollapsed: event.target.checked })}
                />
                <span>
                  <span className="block text-sm font-medium text-slate-800 dark:text-slate-100">精读卡片默认折叠小节</span>
                  <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">首次展开前按模块折叠，减少长文干扰。</span>
                </span>
              </label>
            </div>

            <div>
              <label className="form-label" htmlFor="settings-words-per-page">
                Vocabulary：每页词条数 {readerSettings.wordsPerPage}
              </label>
              <input
                id="settings-words-per-page"
                type="range"
                min="5"
                max="50"
                step="5"
                value={readerSettings.wordsPerPage}
                onChange={(event) =>
                  patchReaderSettings({ wordsPerPage: Number.parseInt(event.target.value, 10) })
                }
                className="mt-1 w-full cursor-pointer accent-slate-700 dark:accent-slate-300"
              />
              <div className="mt-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>5</span>
                <span>50</span>
              </div>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section className="surface-card w-full space-y-5">
          <div className="flex items-start gap-3">
            <Info className="mt-1 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h2 className="section-title">About</h2>
                <p className="section-description">版本信息与存储说明。</p>
              </div>
            </div>
          </div>

          <div className="space-y-0 divide-y divide-slate-200/70 dark:divide-white/10">
            <div className="flex items-center justify-between gap-4 py-3 text-sm">
              <span className="text-slate-500 dark:text-slate-400">Version</span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 dark:bg-white/[0.06] dark:text-slate-300">{APP_VERSION}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3 text-sm">
              <span className="text-slate-500 dark:text-slate-400">Last Updated</span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 dark:bg-white/[0.06] dark:text-slate-300">{APP_LAST_UPDATED}</span>
            </div>
            <div className="py-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
              <p>
                <span className="font-medium text-slate-800 dark:text-slate-100">Storage</span>
                ：文章、句子库、生词、笔记、词条标注与 AI 配置等均保存在本机{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">localStorage</code>
                。清除站点数据会一并删除，请定期使用 Backup 导出。
              </p>
            </div>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
