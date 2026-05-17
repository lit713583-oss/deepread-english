import type { Settings } from '../types';
import { storage } from './storage';

/** 阅读/显示类设置变更后派发，Layout 与 Reader 等可同步 DOM */
export const READER_DISPLAY_CHANGED_EVENT = 'deepread:reader-display-changed';

export function applyReaderDisplayToDocument(settings: Settings): void {
  const root = document.documentElement;
  root.dataset.appFontScale = settings.globalFontSize;
  root.dataset.appDensity = settings.interfaceDensity;
  root.dataset.appPageMargin = settings.pageMargin;
}

/** 将阅读/显示设置写入 localStorage 并同步 DOM，供 Settings 等即时生效 */
export function persistReaderDisplayPreferences(settings: Settings): void {
  storage.saveReaderSettings(settings);
  applyReaderDisplayToDocument(settings);
  // Defer event dispatch to next macrotask to avoid React setState-in-render
  // warning when called from a Settings onChange handler that synchronously
  // wakes Layout's event listener which calls setReaderUi().
  setTimeout(() => {
    window.dispatchEvent(new Event(READER_DISPLAY_CHANGED_EVENT));
  }, 0);
}
