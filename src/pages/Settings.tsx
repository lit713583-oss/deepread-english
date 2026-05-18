import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Database,
  DatabaseBackup,
  Info,
  KeyRound,
  Palette,
  Settings as SettingsIcon,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader, PageShell } from '../components/PageLayout';
import { SelectControl, type SelectOption } from '../components/SelectControl';
import {
  clearImportedDictionary,
  importLocalDictionaryCsv,
  importLocalDictionaryJson,
  readImportedDictionary,
} from '../lib/dictionary/importedDictionary';
import { clearIndexedDictionary, getDictionaryMeta } from '../lib/dictionary/indexedDbDictionary';
import { persistReaderDisplayPreferences } from '../lib/displaySettings';
import { syncLegacyFieldsFromPurposeDepth } from '../lib/readingModeCompat';
import { storage } from '../lib/storage';
import { APP_LAST_UPDATED, APP_VERSION } from '../lib/version';
import type {
  AiProvider,
  AiSettings,
  GlobalFontSize,
  InterfaceDensity,
  PageMarginPreset,
  Settings as ReaderSettings,
} from '../types';

type SettingsTab = 'ai' | 'reading' | 'display' | 'dictionary' | 'data' | 'about';

const providerOptions: Array<{ value: AiProvider; label: string }> = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'glm', label: 'GLM' },
  { value: 'custom', label: 'Custom OpenAI-Compatible' },
];

const modelOptionsByProvider: Record<AiProvider, string[]> = {
  openai: ['gpt-5.1', 'gpt-5.1-mini', 'gpt-4.1', 'gpt-4.1-mini'],
  deepseek: ['deepseek-chat', 'deepseek-reasoner'],
  glm: ['GLM-4', 'GLM-4.6V', 'GLM-4.5-Air', 'GLM-4.7-Flash', 'GLM-4.5-Flash'],
  custom: [],
};

function getModelOptions(settings: AiSettings): Array<SelectOption<string>> {
  if (settings.provider === 'custom') return [];

  const models = modelOptionsByProvider[settings.provider];
  const normalizedModels = settings.model && !models.includes(settings.model) ? [settings.model, ...models] : models;
  return normalizedModels.map((model) => ({ value: model, label: model }));
}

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

const settingsTabs: Array<{
  id: SettingsTab;
  label: string;
  description: string;
  icon: typeof KeyRound;
}> = [
  { id: 'ai', label: 'AI 设置', description: 'Provider 与 API Key', icon: KeyRound },
  { id: 'reading', label: '阅读与精读', description: '翻译、精读与词表', icon: BookOpen },
  { id: 'display', label: '显示', description: '字号、密度与朗读', icon: Palette },
  { id: 'dictionary', label: '词典', description: 'ECDICT 与自定义词库', icon: Database },
  { id: 'data', label: '数据与备份', description: '本地数据入口', icon: DatabaseBackup },
  { id: 'about', label: '关于', description: '版本与存储说明', icon: Info },
];

function applyDisplayAndReading(next: ReaderSettings) {
  persistReaderDisplayPreferences(next);
}

function SettingPanel({
  title,
  description,
  children,
}: {
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="settings-panel">
      <div className="settings-panel-head">
        <div>
          <h2 className="settings-panel-title">{title}</h2>
          <p className="settings-panel-description">{description}</p>
        </div>
      </div>
      <div className="settings-row-list">{children}</div>
    </section>
  );
}

function SettingRow({
  title,
  description,
  children,
  wide = false,
  emphasized = false,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  emphasized?: boolean;
}) {
  const rowClass = [
    'setting-row',
    wide ? 'setting-row--wide' : '',
    emphasized ? 'setting-row--emphasized' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={rowClass}>
      <div className="setting-row-copy">
        <h3 className="setting-row-title">{title}</h3>
        {description ? <p className="setting-row-description">{description}</p> : null}
      </div>
      <div className="setting-row-control">{children}</div>
    </div>
  );
}

function RadioGroup<TValue extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: TValue;
  options: Array<{ value: TValue; label: string }>;
  onChange: (value: TValue) => void;
}) {
  return (
    <div className="settings-segmented" role="radiogroup">
      {options.map((option) => (
        <label key={option.value} className={option.value === value ? 'settings-choice settings-choice--active' : 'settings-choice'}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

function ToggleControl({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="settings-toggle">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span aria-hidden />
      <strong>{label}</strong>
    </label>
  );
}

export function Settings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('ai');
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(() => storage.getReaderSettings());
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => storage.getAiSettings());
  const [aiSavedFlash, setAiSavedFlash] = useState(false);
  const [autoSavedFlash, setAutoSavedFlash] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title?: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  }>({ open: false, message: '', onConfirm: () => {} });

  const [customDictionaryMessage, setCustomDictionaryMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [importedDictionaryCount, setImportedDictionaryCount] = useState(() => readImportedDictionary().length);
  const customDictionaryFileInputRef = useRef<HTMLInputElement | null>(null);

  const [ecdictMeta, setEcdictMeta] = useState<Awaited<ReturnType<typeof getDictionaryMeta>> | null>(null);
  const [ecdictProgress, setEcdictProgress] = useState<{ current: number; total: number } | null>(null);
  const [isEcdictImporting, setIsEcdictImporting] = useState(false);
  const [ecdictImportMessage, setEcdictImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [ecdictCorruptedWarning, setEcdictCorruptedWarning] = useState<string | null>(null);
  const ecdictFileInputRef = useRef<HTMLInputElement | null>(null);

  const autoSaveTimerRef = useRef<number | null>(null);

  const closeConfirmDialog = useCallback(() => {
    setConfirmDialog({ open: false, message: '', onConfirm: () => {} });
  }, []);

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

  useEffect(() => {
    void getDictionaryMeta().then(setEcdictMeta);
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
    setConfirmDialog({
      open: true,
      title: '清除 AI 设置',
      message: '确定清除 AI Provider 配置与本地保存的 API Key 吗？',
      confirmLabel: '清除设置',
      onConfirm: () => {
        storage.clearAiSettings();
        setAiSettings(storage.getDefaultAiSettings('openai'));
        window.dispatchEvent(new Event('deepread:settings-saved'));
        setAiSavedFlash(true);
        window.setTimeout(() => setAiSavedFlash(false), 2800);
        closeConfirmDialog();
      },
    });
  };

  const handleProviderChange = (provider: AiProvider) => {
    const defaults = storage.getDefaultAiSettings(provider);
    setAiSettings((currentSettings) => ({
      ...defaults,
      apiKey: currentSettings.apiKey,
    }));
  };

  const handleImportCustomDictionary = async (file: File | undefined) => {
    if (!file) return;

    try {
      const text = await file.text();
      const isCsv = file.name.toLowerCase().endsWith('.csv') || file.type.includes('csv');

      if (isCsv) {
        const firstLine = text.split('\n')[0].toLowerCase();
        const ecdictHeaders = ['word', 'phonetic', 'definition', 'translation', 'pos', 'collins', 'oxford', 'tag', 'bnc', 'frq', 'exchange'];
        const hasEcdictHeaders = ecdictHeaders.filter((header) => firstLine.includes(header)).length >= 5;

        if (hasEcdictHeaders) {
          setCustomDictionaryMessage({
            type: 'error',
            text: '检测到这像是 ECDICT CSV。请使用「ECDICT Local Dictionary Engine」导入，不要用普通词库导入。',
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
    setConfirmDialog({
      open: true,
      title: '清空导入词库',
      message: '确定清空用户导入词库吗？内置词库不会受影响。',
      confirmLabel: '清空词库',
      danger: true,
      onConfirm: () => {
        clearImportedDictionary();
        setImportedDictionaryCount(0);
        setCustomDictionaryMessage({ type: 'success', text: '已清空用户导入词库。' });
        closeConfirmDialog();
      },
    });
  };

  const handleImportEcdictCsv = async (file: File | undefined) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setEcdictImportMessage({ type: 'error', text: 'ECDICT 仅支持 CSV 格式文件。' });
      return;
    }

    try {
      const headerSlice = (await file.slice(0, 2048).text()).replace(/^\uFEFF/, '');
      const firstLine = headerSlice.split('\n')[0].toLowerCase().trim();
      const missingFields = ['word', 'translation', 'definition'].filter((field) => !firstLine.includes(field));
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
      setCustomDictionaryMessage(null);

      const totalSkipped = result.skipped + result.corrupted;
      setEcdictImportMessage({
        type: 'success',
        text: `ECDICT 导入完成：${result.imported.toLocaleString()} 条词条，${result.aliasesCount.toLocaleString()} 个词形别名，跳过 ${totalSkipped} 条。`,
      });

      if (result.corrupted > 0) {
        setEcdictCorruptedWarning(
          `检测到 ${result.corrupted} 条 #NAME? 词条，可能是 Excel 打开/保存导致的污染，已跳过。建议从 GitHub Raw 重新下载原始 ecdict.csv，不要用 Excel 另存。`,
        );
      } else {
        setEcdictCorruptedWarning(null);
      }
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : String(error);
      console.error('ECDICT import error:', error);

      const userMessage =
        rawMessage.includes("Failed to execute 'put' on 'IDBObjectStore'") || rawMessage.includes('key path did not yield a value')
          ? 'ECDICT 写入 IndexedDB 失败：某条词条缺少 normalizedWord 或 alias 缺少 normalizedAlias。请检查 CSV header 是否为原始 ECDICT 格式（word, phonetic, definition, translation, pos, collins, oxford, tag, bnc, frq, exchange）。'
          : rawMessage;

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

  const handleClearEcdictDictionary = () => {
    setConfirmDialog({
      open: true,
      title: '清空 ECDICT',
      message: '确定清空 ECDICT 本地词典吗？此操作不可恢复，需要重新导入 CSV 文件。',
      confirmLabel: '清空 ECDICT',
      danger: true,
      onConfirm: async () => {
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
        closeConfirmDialog();
      },
    });
  };

  return (
    <PageShell className="settings-page-shell">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="设置按使用场景分组。AI 设置需要手动保存；显示与阅读偏好会即时写入本机。"
        leadingIcon={
          <span className="relative flex h-full w-full items-center justify-center" aria-hidden>
            <SettingsIcon className="h-6 w-6" />
            <SlidersHorizontal className="pointer-events-none absolute bottom-0.5 right-0.5 h-3.5 w-3.5 opacity-55" />
          </span>
        }
      />

      <div className="settings-shell settings-workspace">
        <aside className="settings-sidebar" aria-label="Settings categories">
          <div className="settings-sidebar-title">Categories</div>
          <div className="settings-sidebar-list">
            {settingsTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={isActive ? 'settings-nav-item settings-nav-item--active' : 'settings-nav-item'}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="settings-mobile-tabs" aria-label="Settings categories">
          {settingsTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={isActive ? 'settings-mobile-tab settings-mobile-tab--active' : 'settings-mobile-tab'}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {tab.label}
              </button>
            );
          })}
        </div>

        <main className="settings-content">
          {aiSavedFlash ? <div className="message-success">AI 设置已保存或已清除。</div> : null}
          {autoSavedFlash && activeTab !== 'ai' ? <div className="message-success">已保存到本机。</div> : null}

          {activeTab === 'ai' ? (
            <SettingPanel title="AI Provider" description="用于翻译、精读和句子分析。API Key 只保存在当前浏览器。">
              <SettingRow title="Provider" description="选择 AI 服务商。">
                <SelectControl
                  id="settings-provider"
                  value={aiSettings.provider}
                  onChange={handleProviderChange}
                  options={providerOptions}
                  className="settings-control-md"
                />
              </SettingRow>

              <SettingRow title="API Key" description="仅保存在本机浏览器，不会上传至 DeepRead 服务器。" wide>
                <input
                  id="settings-api-key"
                  type="password"
                  value={aiSettings.apiKey}
                  onChange={(event) => setAiSettings((currentSettings) => ({ ...currentSettings, apiKey: event.target.value }))}
                  placeholder="在此粘贴提供商 API Key"
                  className="form-control settings-control-lg"
                  autoComplete="off"
                />
              </SettingRow>

              <SettingRow title="Base URL" description="OpenAI-compatible Chat Completions endpoint。" wide>
                <input
                  id="settings-base-url"
                  type="url"
                  value={aiSettings.baseUrl}
                  onChange={(event) => setAiSettings((currentSettings) => ({ ...currentSettings, baseUrl: event.target.value }))}
                  placeholder="https://api.example.com/v1"
                  className="form-control settings-control-lg"
                />
              </SettingRow>

              <SettingRow title="Model" description="用于精读、翻译和句子分析。">
                {getModelOptions(aiSettings).length > 0 ? (
                  <SelectControl
                    id="settings-model"
                    value={aiSettings.model}
                    onChange={(model) => setAiSettings((currentSettings) => ({ ...currentSettings, model }))}
                    options={getModelOptions(aiSettings)}
                    className="settings-control-md"
                  />
                ) : (
                  <input
                    id="settings-model"
                    name="deepread-ai-model"
                    type="text"
                    value={aiSettings.model}
                    onChange={(event) => setAiSettings((currentSettings) => ({ ...currentSettings, model: event.target.value }))}
                    placeholder="模型名称"
                    className="form-control settings-control-md"
                    autoComplete="off"
                  />
                )}
              </SettingRow>

              <div className="settings-actions">
                <Button type="button" onClick={handleSaveAi} variant="primary" size="md" className="h-10 w-full sm:w-[180px]">
                  保存 AI 设置
                </Button>
                <Button type="button" onClick={handleClearAiSettings} variant="secondary" size="md" className="h-10 w-full sm:w-[140px]">
                  清除 AI 设置
                </Button>
              </div>
            </SettingPanel>
          ) : null}

          {activeTab === 'reading' ? (
            <SettingPanel title="阅读与精读" description="影响 Reader 内的翻译、AI 精读、默认折叠和词表分页。">
              <SettingRow title="Translation Mode" description="AI 在线翻译或本地词典查词偏好。">
                <RadioGroup
                  name="translationMode"
                  value={readerSettings.translationMode}
                  onChange={(translationMode) => patchReaderSettings({ translationMode })}
                  options={[
                    { value: 'ai', label: 'AI 在线翻译' },
                    { value: 'local', label: '本地词典查词' },
                  ]}
                />
              </SettingRow>

              <SettingRow title="Analysis Purpose" description="决定下一次 AI 精读侧重点；与旧版 Close Reading Mode 字段同步。">
                <SelectControl
                  id="settings-analysis-purpose"
                  value={readerSettings.analysisPurpose}
                  onChange={(analysisPurpose) => {
                    commitReaderSettings({
                      ...readerSettings,
                      analysisPurpose,
                      ...syncLegacyFieldsFromPurposeDepth(analysisPurpose, readerSettings.outputDepth),
                    });
                  }}
                  options={[
                    { value: 'comprehension', label: '精读理解' },
                    { value: 'grammar', label: '长难句语法' },
                    { value: 'ielts_reading', label: '雅思阅读' },
                    { value: 'writing_transfer', label: '写作迁移' },
                    { value: 'ielts_reading_writing_coach', label: '雅思读写迁移' },
                    { value: 'custom_note', label: '自定义讲义' },
                  ]}
                  className="settings-control-md"
                />
              </SettingRow>

              <SettingRow
                title="Output Depth"
                emphasized
                description={
                  readerSettings.outputDepth === 'stepwise'
                    ? '超深度分步精读会分 4 步独立生成，token 消耗最高，生成时间较长。'
                    : '控制输出长度；与旧版 Detail Level 同步。'
                }
              >
                <SelectControl
                  id="settings-output-depth"
                  value={readerSettings.outputDepth}
                  onChange={(outputDepth) => {
                    if (import.meta.env.DEV) {
                      console.log('[OutputDepth Settings change]', {
                        previousDepth: readerSettings.outputDepth,
                        nextDepth: outputDepth,
                      });
                    }
                    commitReaderSettings({
                      ...readerSettings,
                      outputDepth,
                      ...syncLegacyFieldsFromPurposeDepth(readerSettings.analysisPurpose, outputDepth),
                    });
                  }}
                  options={[
                    { value: 'quick', label: '快速' },
                    { value: 'standard', label: '标准' },
                    { value: 'deep', label: '深入' },
                    { value: 'full', label: '完整（token 更高）' },
                    { value: 'stepwise', label: '超深度分步精读（token 最高）' },
                  ]}
                  className="settings-control-md"
                />
              </SettingRow>

              <SettingRow title="精读默认设置" description="首次展开前按模块折叠，减少长文干扰。">
                <ToggleControl
                  checked={readerSettings.closeReadingDefaultCollapsed}
                  onChange={(closeReadingDefaultCollapsed) => patchReaderSettings({ closeReadingDefaultCollapsed })}
                  label="默认折叠小节"
                />
              </SettingRow>

              <SettingRow title={`Vocabulary Goal：每页 ${readerSettings.wordsPerPage} 条`} description="控制 Vocabulary 页面每页词条数量。">
                <div className="settings-range-control">
                  <input
                    id="settings-words-per-page"
                    type="range"
                    min="5"
                    max="50"
                    step="5"
                    value={readerSettings.wordsPerPage}
                    onChange={(event) => patchReaderSettings({ wordsPerPage: Number.parseInt(event.target.value, 10) })}
                  />
                  <div>
                    <span>5</span>
                    <span>50</span>
                  </div>
                </div>
              </SettingRow>
            </SettingPanel>
          ) : null}

          {activeTab === 'display' ? (
            <SettingPanel title="显示" description="这些偏好会即时应用并自动保存。">
              <SettingRow title="Global Font Size" description="影响导航、按钮、卡片、表单等整体界面。">
                <RadioGroup
                  name="globalFontSize"
                  value={readerSettings.globalFontSize}
                  onChange={(globalFontSize) => patchReaderSettings({ globalFontSize })}
                  options={globalFontLabels}
                />
              </SettingRow>
              <SettingRow title="Interface Density" description="粗略调整卡片内边距与页面区块间距。">
                <RadioGroup
                  name="interfaceDensity"
                  value={readerSettings.interfaceDensity}
                  onChange={(interfaceDensity) => patchReaderSettings({ interfaceDensity })}
                  options={densityLabels}
                />
              </SettingRow>
              <SettingRow title="Reader Font Size" description="只影响 Reader 阅读区正文。">
                <RadioGroup
                  name="fontSize"
                  value={readerSettings.fontSize}
                  onChange={(fontSize) => patchReaderSettings({ fontSize })}
                  options={[
                    { value: 'small', label: 'Small' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'large', label: 'Large' },
                    { value: 'extraLarge', label: 'Extra Large' },
                  ]}
                />
              </SettingRow>
              <SettingRow title="Speech" description="查词时自动播放发音，不消耗 AI Token。">
                <ToggleControl
                  checked={readerSettings.autoPronounceOnLookup}
                  onChange={(autoPronounceOnLookup) => patchReaderSettings({ autoPronounceOnLookup })}
                  label="自动播放发音"
                />
              </SettingRow>
              <SettingRow title="Reader Line Height" description="调整 Reader 正文阅读节奏。">
                <RadioGroup
                  name="lineHeight"
                  value={readerSettings.lineHeight}
                  onChange={(lineHeight) => patchReaderSettings({ lineHeight })}
                  options={[
                    { value: 'comfortable', label: 'Comfortable' },
                    { value: 'spacious', label: 'Spacious' },
                  ]}
                />
              </SettingRow>
              <SettingRow title="Page Margin" description="作用于非 Reader 页面与阅读纸宽度留白。">
                <RadioGroup
                  name="pageMargin"
                  value={readerSettings.pageMargin}
                  onChange={(pageMargin) => patchReaderSettings({ pageMargin })}
                  options={pageMarginLabels}
                />
              </SettingRow>
            </SettingPanel>
          ) : null}

          {activeTab === 'dictionary' ? (
            <div className="settings-dictionary-stack space-y-4">
              <SettingPanel title="ECDICT Local Dictionary Engine" description="大型本地英汉词典，导入后 Reader 本地查词会自动使用。">
                {ecdictImportMessage ? (
                  <div className={ecdictImportMessage.type === 'success' ? 'message-success' : 'message-error'}>{ecdictImportMessage.text}</div>
                ) : null}
                {ecdictCorruptedWarning ? <div className="message-warning">{ecdictCorruptedWarning}</div> : null}

                <SettingRow title="ECDICT CSV" description="导入原始 CSV 到 IndexedDB，不进入主 bundle，也不随普通 backup 导出完整词条。">
                  <div className="settings-button-group">
                    <Button
                      type="button"
                      onClick={() => ecdictFileInputRef.current?.click()}
                      disabled={isEcdictImporting}
                      variant="secondary"
                      size="md"
                      className="h-10 w-full sm:w-[180px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isEcdictImporting ? '导入中...' : '导入 ECDICT CSV'}
                    </Button>
                    <Button
                      type="button"
                      onClick={handleClearEcdictDictionary}
                      disabled={!ecdictMeta || isEcdictImporting}
                      variant="danger"
                      size="md"
                      className="h-10 w-full sm:w-[140px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      清空 ECDICT
                    </Button>
                  </div>
                </SettingRow>

                {ecdictProgress ? (
                  <div className="settings-progress">
                    <div>
                      <span>导入进度</span>
                      <span>{ecdictProgress.current.toLocaleString()} / {ecdictProgress.total.toLocaleString()}</span>
                    </div>
                    <div>
                      <span style={{ width: `${ecdictProgress.total > 0 ? (ecdictProgress.current / ecdictProgress.total) * 100 : 0}%` }} />
                    </div>
                  </div>
                ) : null}

                {ecdictMeta ? (
                  <div className="settings-meta-grid">
                    <span>Source <strong>{ecdictMeta.source}</strong></span>
                    <span>License <strong>{ecdictMeta.license}</strong></span>
                    <span>Entries <strong>{ecdictMeta.entriesCount.toLocaleString()}</strong></span>
                    <span>Imported <strong>{new Date(ecdictMeta.importedAt).toLocaleDateString()}</strong></span>
                  </div>
                ) : null}

                <details className="settings-details">
                  <summary>查看导入说明</summary>
                  <p>
                    ECDICT 是开源英汉词典数据（MIT License），支持 77 万+ 词条。请保留原始 LICENSE 与 attribution。来源：
                    https://github.com/skywind3000/ECDICT
                  </p>
                </details>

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
              </SettingPanel>

              <SettingPanel title="Custom Small Dictionary Import" description={`导入你自己整理的小型 JSON/CSV 词库。当前已导入 ${importedDictionaryCount} 条。`}>
                {customDictionaryMessage ? (
                  <div className={customDictionaryMessage.type === 'success' ? 'message-success' : 'message-error'}>{customDictionaryMessage.text}</div>
                ) : null}

                <SettingRow title="自定义词库" description="适合小型自建词库；不适合 ECDICT 大词典。">
                  <div className="settings-button-group">
                    <Button type="button" onClick={() => customDictionaryFileInputRef.current?.click()} variant="secondary" size="md" className="h-10 w-full sm:w-[220px]">
                      导入自定义词库
                    </Button>
                    <Button
                      type="button"
                      onClick={handleClearImportedDictionary}
                      disabled={importedDictionaryCount === 0}
                      variant="danger"
                      size="md"
                      className="h-10 w-full sm:w-[140px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      清空导入词库
                    </Button>
                  </div>
                </SettingRow>

                <details className="settings-details">
                  <summary>查看字段说明</summary>
                  <p>
                    请仅导入你有权使用的词典数据。JSON 支持对象数组；CSV 支持 word, lemma, phonetic, ipa, partOfSpeech,
                    meaningCn, meaningEn, examples, synonyms, ieltsReplacements, level, tags 等字段。
                  </p>
                </details>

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
              </SettingPanel>
            </div>
          ) : null}

          {activeTab === 'data' ? (
            <SettingPanel title="数据与备份" description="备份与导出功能保留在 Backup 页面，这里只提供入口提示。">
              <div className="settings-empty-state">
                <DatabaseBackup className="h-5 w-5" aria-hidden />
                <div>
                  <h3>本地数据仍由 Backup 页面管理</h3>
                  <p>为了避免危险操作混在常用设置里，导出、导入和清空本地学习数据继续放在 Backup 工作区。</p>
                </div>
              </div>
            </SettingPanel>
          ) : null}

          {activeTab === 'about' ? (
            <SettingPanel title="关于" description="版本信息与本地存储说明。">
              <SettingRow title="Version">
                <span className="settings-code-pill">{APP_VERSION}</span>
              </SettingRow>
              <SettingRow title="Last Updated">
                <span className="settings-code-pill">{APP_LAST_UPDATED}</span>
              </SettingRow>
              <SettingRow title="Storage" description="文章、句子库、生词、笔记、词条标注与 AI 配置等均保存在本机 localStorage。">
                <span className="settings-muted-pill">Local-first</span>
              </SettingRow>
            </SettingPanel>
          ) : null}
        </main>
      </div>

      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        danger={confirmDialog.danger}
        onConfirm={confirmDialog.onConfirm}
        onCancel={closeConfirmDialog}
      />
    </PageShell>
  );
}
