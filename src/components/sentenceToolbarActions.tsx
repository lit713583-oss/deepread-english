import { BookMarked, Languages, Share2, Type, Zap } from 'lucide-react';
import type { ToolbarAction } from './SentenceToolbar';

export function createDefaultActions(
  onTranslate: () => void,
  onStructure: () => void,
  onLogical: () => void,
  onLearn: () => void,
  onShare: () => void,
): ToolbarAction[] {
  return [
    {
      id: 'translate',
      label: 'Translation',
      icon: <Languages size={18} />,
      onClick: onTranslate,
      color: 'blue',
    },
    {
      id: 'structure',
      label: 'Structure',
      icon: <Type size={18} />,
      onClick: onStructure,
      color: 'purple',
    },
    {
      id: 'logical',
      label: 'Logic',
      icon: <Zap size={18} />,
      onClick: onLogical,
      color: 'amber',
    },
    {
      id: 'learn',
      label: 'Learn',
      icon: <BookMarked size={18} />,
      onClick: onLearn,
      color: 'green',
    },
    {
      id: 'share',
      label: 'Share',
      icon: <Share2 size={18} />,
      onClick: onShare,
      color: 'rose',
    },
  ];
}
