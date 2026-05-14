# 高质感精读界面 - 完整集成指南

## 📁 生成的文件结构

```
src/components/
├── PageShell.tsx              ✨ 基础页面框架
├── SentenceAnalysisCard.tsx   📊 精读分析卡片
├── SentenceToolbar.tsx        🎯 底部操作栏
└── ReadingInterface.tsx       🎨 完整交互示例

src/pages/
├── SentenceBankNew.tsx        📖 简洁演示
└── ComponentShowcase.tsx      🎭 完整功能展示
```

---

## v0.3.8 精读排版与模式（Formatter / Purpose / Depth）

### Formatter pipeline（保序）

实现位于 `src/lib/analysisFormatter.ts`，主入口为 `formatAnalysisMarkdown`：

1. `normalizeInput`：统一换行、去掉首尾多余空白，保留段落间空行与列表/表格/加粗等结构。
2. `detectBlocks`：将正文切成 heading / paragraph / list / table / code 块；**讲义式 `1. 句子主干` 行优先识别为标题**，避免被误判为列表。
3. `detectHeading`：支持 `【原句】`、`【1. 句子主干】`、`#` / `##` / `###`、`**标题**`、`1. xxx`、`三、xxx`、`（一）xxx`、`xxx：` 等形式。
4. `createSections`：遇标题新开 section，标题间内容归入当前 section；记录 `originalIndex`，**绝不按 canonicalKey 重排**。
5. `outputFormattedMarkdown`：按 `originalIndex` 输出 `##` 标题与正文；用户原有编号保留；无标题时输出 `## 精读笔记`。

### 展示层保序

- 右侧卡片按 Markdown 中 `##` 出现的**文档顺序**拆 section（`splitMarkdownSectionsInDocumentOrder`），默认**不再**按旧版 mode 自动重排。
- 「按当前模式整理顺序」才调用 `reorderAnalysisMarkdownByPurpose`。

### 编辑器清空

- **清空编辑器**：仅 `draftAnalysis` 清空，不写句子库。
- **清空当前精读**：`Reader` 中 `confirm` 后 `upsertSentenceNote` 将 `analysis` 置空，并更新 `analysisEditedAt` / `analysisEditedManually`。

### Analysis Purpose / Output Depth（数据结构）

- Type：`AnalysisPurpose`、`OutputDepth`（见 `src/types/index.ts`）。
- `Settings` 同时保留 `analysisPurpose` / `outputDepth` 与兼容字段 `closeReadingMode` / `closeReadingDetailLevel`（由 `storage.normalizeReaderSettings` 与 `readingModeCompat` 同步）。
- `SentenceNote` 可选：`analysisPurpose`、`outputDepth`、`analysisVersion`；旧字段 `analysisMode`、`analysisDetailLevel` 仍可读。

---

## v0.3.9 精读展示层级与 Reader 工具条

### 模块分组（保序）

- `splitMarkdownSectionsInDocumentOrder` 仍按文档顺序产出 `##` 小节列表。
- `groupAnalysisViewSections`（`src/lib/analysisHierarchy.ts`）在**不改变各小节相对顺序**的前提下，将小节归入一级模块：**原句 / 核心理解 / 细节拆解 / 雅思阅读 / 写作迁移 / 轮到你仿写 / 其他**（与常见中文讲义【1. 句子主干】…【9. 轮到你仿写】对应）；**仅最外层**使用可折叠模块头，模块内为带标题的小节卡片。
- 小节内容仍走 `beautifySubheadingsInContent` + `SectionContent`：结构类标题优先解析为语法卡片；同义替换识别为表格；写作迁移类在检测到多行 `-` / `*` 列表时可栅格卡片化；练习类标题走虚线「练习区」样式。

### 句子工具条 vs 划词工具条

- 句子级：`InlineSentenceToolbar`，锚定在**当前激活句**附近（视口不足时翻转到句上方）。
- 词组级：`InlineTermToolbar`，以选区 **首行顶边** 为「上方」锚点、**末行底边** 为「下方」锚点；与选区保持约 **10px** 间隙，**不得压住选区高亮**；与句子条若垂直重叠则尝试另一侧或挪位；`z-index` 划词条高于句子条。
- 二者经 `createPortal` 挂到 `document.body`；外层 `pointer-events-none`、工具条 `pointer-events-auto`，减少对正文点击的阻挡。

### v0.3.9-r2 标题映射补充

- `analysisFormatter` 增补 **容易误读**、**题型风险** 等同义标题，归入「雅思阅读」模块展示。

### v0.3.9-r3 展示与工具条补充

- **划词条**：`computeTermSelectionLayout` 汇总各行 `ClientRect`；`updateFloatingToolbarPositions` 以候选队列（首行上 → 末行下 → 右 → 左 → 句下）调用 `tryPosition`，凡与任一选区行 rect 或句子条带相交则丢弃该候选。
- **小节卡片**：`close-read-subsection-title` / `close-read-subsection-body` 包裹 `SectionContent`；`MarkdownContent` 加强 `strong`、`h3`/`h4`、`blockquote`、列表间距。
- **类型化小节**：`SectionContent` 对摘要 / 雅思（`定位词：` 等标签行分块）/ 写作（示范标题拆卡）/ 仿写占位 / 结构卡「解释」行等分支渲染；失败路径仍回退到 `MarkdownContent`。

---

## 🚀 快速开始

### 方式1：完整集成（推荐）

在 `src/App.tsx` 中添加路由：

```tsx
import { ComponentShowcase } from './pages/ComponentShowcase';
import { ReadingInterface } from './components/ReadingInterface';

// 在路由配置中添加
<Route path="/reading-showcase" element={<ComponentShowcase />} />
<Route path="/deep-reading" element={<ReadingInterface />} />
```

### 方式2：单独使用某个组件

```tsx
import { PageShell, PageHeader, PageSection } from './components/PageShell';
import { SentenceAnalysisCard, AnalysisData } from './components/SentenceAnalysisCard';
import { SentenceToolbar } from './components/SentenceToolbar';

// 在你的页面中使用
<PageShell>
  <PageHeader title="My Page" />
  <PageSection>
    <SentenceAnalysisCard data={analysisData} />
  </PageSection>
</PageShell>
```

---

## 🎨 组件详解

### 1. **PageShell** - 页面容器框架

```tsx
<PageShell className="custom-class">
  {/* 页面内容 */}
</PageShell>
```

**特性：**
- 渐变背景（从 slate-50 到 slate-100）
- 响应式设计
- 完整暗黑模式支持

---

### 2. **PageHeader** - 页面标题头

```tsx
<PageHeader 
  title="Close Reading"
  subtitle="Deep analysis of sentences"
>
  {/* 可选：额外内容如筛选栏 */}
</PageHeader>
```

**特性：**
- 毛玻璃背景效果
- 可选副标题
- 插槽支持

---

### 3. **PageSection** - 内容区域

```tsx
<PageSection className="pb-32">
  {/* 主要内容，自动 1120px 居中 */}
</PageSection>
```

**特性：**
- 1120px 最大宽度
- 自动横向居中
- 响应式内边距

---

### 4. **SentenceAnalysisCard** - 精读卡片

#### 数据结构 (`AnalysisData`)

```tsx
interface AnalysisData {
  // 必需
  sentence: string;           // 英文句子
  source: string;             // 来源
  status: StatusType;         // new | learning | mastered | needs_review | ignored

  // 可选
  translation?: string;       // 中文翻译
  structure?: {
    subject?: string;
    verb?: string;
    object?: string;
    modifiers?: string[];
    analysis?: string;
  };
  logicalRelation?: {
    type?: string;            // 'Cause-Effect' | 'Contrast' 等
    connectors?: string[];    // 连接词
    analysis?: string;
  };
  keyVocabulary?: Array<{
    word: string;
    meaning: string;
    type?: 'noun' | 'verb' | 'adjective' | 'adverb';
    importance?: 'high' | 'medium' | 'low';
  }>;
  generatedAt?: string;
  metadata?: {
    articleId?: string;
    articleTitle?: string;
    paragraphIndex?: number;
  };
}
```

#### 使用示例

```tsx
const analysisData: AnalysisData = {
  sentence: 'The advancement has altered the trajectory.',
  source: 'AI Report - Chapter 2',
  status: 'learning',
  translation: '这个进步改变了...的轨迹。',
  structure: {
    subject: 'The advancement',
    verb: 'has altered',
    object: 'the trajectory',
  },
  keyVocabulary: [
    {
      word: 'advancement',
      meaning: 'progress',
      type: 'noun',
      importance: 'high',
    },
  ],
  generatedAt: new Date().toISOString(),
};

<SentenceAnalysisCard
  data={analysisData}
  onCopy={() => console.log('copied')}
  onShare={() => console.log('share')}
/>
```

**特性：**
- ✨ 平滑的展开/折叠动画
- 🎨 圆角、阴影、渐变背景
- 📊 多层级内容展示
- 🌈 颜色编码（蓝-主题、紫-动词、粉-宾语、琥珀-修饰）
- 📋 复制和分享按钮
- 🌙 完整暗黑模式

**状态颜色：**
- `new` - 蓝色
- `learning` - 琥珀色
- `mastered` - 绿色
- `needs_review` - 红色
- `ignored` - 灰色

---

### 5. **SentenceToolbar** - 底部操作栏

#### 工厂函数

```tsx
const actions = createDefaultActions(
  onTranslate,      // 翻译按钮回调
  onStructure,      // 结构分析回调
  onLogical,        // 逻辑关系回调
  onLearn,          // 学习回调
  onShare           // 分享回调
);
```

#### 完整使用

```tsx
<SentenceToolbar
  isVisible={isToolbarVisible}
  selectedText="The advancement has altered..."
  actions={actions}
  onClose={() => setIsToolbarVisible(false)}
/>
```

**特性：**
- 🎯 半透明毛玻璃背景
- ⬆️ 底部弹出动画
- 📱 响应式按钮排列
- 🌈 彩色按钮（蓝/紫/琥珀/绿/粉）
- ⌫ 自动关闭按钮

---

## 🎯 交互流程

### 典型的精读工作流

```
1. 用户点击句子
   ↓
2. 句子高亮显示，工具栏弹出
   ↓
3. 用户点击工具栏按钮（如"翻译"）
   ↓
4. 卡片展开并显示对应内容
   ↓
5. 用户可查看：
   - 翻译解析
   - 句子结构
   - 逻辑关系
   - 核心词汇
   ↓
6. 用户点击"学习"将其添加到复习列表
```

---

## 💡 高级自定义

### 自定义按钮

```tsx
const customActions: ToolbarAction[] = [
  {
    id: 'custom-1',
    label: 'Custom Action',
    icon: <YourIcon size={18} />,
    onClick: () => console.log('Custom action triggered'),
    color: 'blue', // 'blue' | 'purple' | 'amber' | 'green' | 'rose'
  },
];

<SentenceToolbar
  isVisible={true}
  actions={customActions}
/>
```

### 自定义样式

所有组件都接受 `className` 属性进行额外自定义：

```tsx
<SentenceAnalysisCard
  data={data}
  className="ring-2 ring-purple-500"
/>

<SentenceToolbar
  isVisible={true}
  actions={actions}
  className="left-10 right-10"  // 自定义宽度
/>
```

---

## 🌙 暗黑模式

所有组件都自动支持暗黑模式，通过以下方式启用：

```tsx
// 在 html 标签上添加 dark 类
document.documentElement.classList.add('dark');
```

颜色会自动调整，无需额外配置。

---

## 📏 响应式设计

| 屏幕尺寸 | 特征 |
|---------|------|
| 手机 (< 640px) | 单列布局、按钮图标仅显示 |
| 平板 (640px - 1024px) | 两列适配、工具栏调整 |
| 桌面 (> 1024px) | 完整三栏布局、1120px 内容宽度 |

---

## ⚙️ 性能优化

1. **内存优化**：卡片状态由组件内部管理
2. **渲染优化**：使用 Tailwind CSS 避免额外 CSS 文件
3. **动画性能**：使用 `transition-all` 和 `duration-300`，GPU加速

---

## 🐛 常见问题

### Q: 卡片不展开怎么办？
A: 检查 `AnalysisData` 是否包含 `translation`、`structure` 等内容数据

### Q: 工具栏不显示？
A: 确保 `isVisible={true}`，并设置 `actions` 数组不为空

### Q: 如何修改颜色？
A: 在组件源码中搜索 `colorClasses` 对象，修改 Tailwind 类名

### Q: 暗黑模式颜色不对？
A: 检查 HTML 上是否有 `dark` 类名

---

## 📚 导入速查

```tsx
// 页面框架
import { PageShell, PageHeader, PageSection } from '@/components/PageShell';

// 分析卡片
import { SentenceAnalysisCard, type AnalysisData } from '@/components/SentenceAnalysisCard';

// 操作栏
import { SentenceToolbar, createDefaultActions, type ToolbarAction } from '@/components/SentenceToolbar';

// 完整示例
import { ReadingInterface } from '@/components/ReadingInterface';
```

---

## 🎬 演示查看

1. **简洁演示**：`npm run dev` → `/sentence-bank-new`
2. **完整展示**：`npm run dev` → `/component-showcase`

---

生成时间：2024年
技术栈：React 18 + TypeScript + Tailwind CSS 3 + Vite
