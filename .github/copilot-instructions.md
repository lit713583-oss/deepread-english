# DeepRead English - MVP

## 项目简介

这是一个英语精读学习工具的 Web MVP（最小可行产品），使用 React + TypeScript + Vite + Tailwind CSS 开发。

## 项目设置完成

- ✅ React + TypeScript + Vite 项目框架
- ✅ Tailwind CSS 样式系统
- ✅ React Router 页面路由
- ✅ 所有依赖已安装
- ✅ 项目已成功编译
- ✅ 开发服务器正在运行

## 快速开始

### 运行开发服务器

项目已在 `http://localhost:5173/` 上运行。如果需要重新启动：

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 项目结构

```
src/
├── components/Layout.tsx      # 主导航和页面布局
├── pages/                     # 四个主要页面
│   ├── Dashboard.tsx          # 首页统计和概览
│   ├── Reader.tsx             # 三栏阅读器（文档列表、阅读区、查词面板）
│   ├── Vocabulary.tsx         # 生词本管理
│   └── Settings.tsx           # 用户设置
├── types/index.ts             # TypeScript 类型定义
├── mocks/data.ts              # Mock 数据（文章和词汇）
├── App.tsx                    # 路由配置
├── index.css                  # Tailwind 全局样式
└── main.tsx                   # 应用入口
```

## 已实现的功能

### 1. Dashboard（首页）
- 统计卡片（文章数、单词数、阅读时长）
- 特色文章列表
- 最近添加的单词展示
- 快速导航链接

### 2. Reader（阅读器）- 三栏布局
- **左栏**：文档列表，可点击切换
- **中栏**：文章阅读区，词汇自动高亮
- **右栏**：查词面板 + AI 助手

### 3. Vocabulary（生词本）
- 搜索和筛选功能
- 多种排序方式
- 难度级别标签
- 编辑和删除操作

### 4. Settings（设置）
- 显示设置（字体、主题、布局）
- 学习偏好配置
- 数据管理选项
- 关于信息

## Mock 数据

项目包含 3 篇示例文章和 5 个示例词汇：

### 文章
1. The Future of Artificial Intelligence
2. Climate Change and Global Warming
3. The Psychology of Learning

### 词汇
- unprecedented (高级)
- mitigate (高级)
- algorithm (中级)
- nuance (中级)
- robust (中级)

## 技术栈

- React 18
- TypeScript 5
- Vite 8
- Tailwind CSS 3
- React Router DOM 6

## 依赖说明

```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.x"
  },
  "devDependencies": {
    "typescript": "^5.x",
    "@vitejs/plugin-react": "^4.x",
    "vite": "^5.x",
    "tailwindcss": "^3.x",
    "postcss": "^8.x",
    "autoprefixer": "^10.x"
  }
}
```

## 下一步开发方向

1. **后端开发**
   - 用户认证系统
   - 数据库集成（文章、词汇、用户进度）
   - API 开发

2. **功能扩展**
   - 文件导入（PDF、EPUB）
   - 单词复习系统（SRS）
   - 学习统计和进度追踪
   - AI 辅导功能

3. **用户体验**
   - 离线支持
   - PWA 改进
   - 移动端优化

## 环境要求

- Node.js >= 16
- npm >= 8

## 开发建议

- 使用 VS Code + TypeScript 扩展开发
- 启用 ESLint 和 Prettier 进行代码格式化
- 在进行大的功能改动前，先更新 Mock 数据的结构

## 注意事项

- 当前使用 Mock 数据，实际数据需要通过后端 API 获取
- Settings 页面的设置目前未持久化，需要连接后端
- 词汇的添加/删除/编辑功能仅为 UI 展示，需要后端支持

## 常见问题

**Q: 如何修改 Mock 数据？**
A: 编辑 `src/mocks/data.ts` 文件

**Q: 如何添加新页面？**
A: 在 `src/pages/` 创建新组件，然后在 `src/App.tsx` 中添加路由

**Q: 如何修改样式？**
A: 使用 Tailwind CSS 类名或在 `src/index.css` 中添加全局样式

**Q: 开发服务器不工作怎么办？**
A: 运行 `npm install` 重新安装依赖，然后 `npm run dev`
