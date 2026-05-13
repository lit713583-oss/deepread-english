import { BookMarked, Languages, MessageSquare, RefreshCw, Zap } from 'lucide-react';
import type { DeepReadToolbarAction } from './DeepReadSentenceToolbar';

export function createDeepReadActions(callbacks: {
  onTranslate?: () => void | Promise<void>;
  onStructure?: () => void | Promise<void>;
  onLogic?: () => void | Promise<void>;
  onLearn?: () => void | Promise<void>;
  onAddNote?: () => void | Promise<void>;
  onReread?: () => void | Promise<void>;
}): DeepReadToolbarAction[] {
  return [
    {
      id: 'translate',
      label: '翻译解析',
      icon: <Languages size={18} />,
      onClick: callbacks.onTranslate || (() => {}),
      color: 'blue',
    },
    {
      id: 'structure',
      label: '句子结构',
      icon: <Zap size={18} />,
      onClick: callbacks.onStructure || (() => {}),
      color: 'purple',
    },
    {
      id: 'logic',
      label: '逻辑分析',
      icon: <BookMarked size={18} />,
      onClick: callbacks.onLogic || (() => {}),
      color: 'amber',
    },
    {
      id: 'learn',
      label: '加入学习',
      icon: <BookMarked size={18} />,
      onClick: callbacks.onLearn || (() => {}),
      color: 'green',
    },
    {
      id: 'note',
      label: '添加笔记',
      icon: <MessageSquare size={18} />,
      onClick: callbacks.onAddNote || (() => {}),
      color: 'rose',
    },
    {
      id: 'reread',
      label: '重新精读',
      icon: <RefreshCw size={18} />,
      onClick: callbacks.onReread || (() => {}),
      color: 'blue',
    },
  ];
}
