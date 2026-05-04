# 🔖 DeepRead English - MVP

英语精读学习工具 Web MVP，帮助用户通过阅读优质英文文章来提高英语水平。

## 功能特性

### ✅ 已实现的功能

#### 1. **Dashboard（首页）**
- 显示统计数据（可用文章数、已保存单词数、阅读时长）
- 特色文章展示
- 最近添加的单词列表
- 快速导航到各功能模块

#### 2. **Reader（阅读器）** - 三栏布局
- **左栏**：文档列表，快速切换文章
- **中栏**：英文阅读区
  - 可点击的高亮单词（已收录的词汇）
  - 流畅的阅读体验
- **右栏**：AI 查词面板
  - 显示单词定义、发音、例句
  - 难度等级标签
  - 添加到词汇库功能
  - AI 助手对话框

#### 3. **Vocabulary（生词本）**
- 完整的词汇管理界面
- 搜索功能（按单词或定义搜索）
- 排序选项：最新优先、最旧优先、字母序、难度级别
- 难度过滤：全部、基础、中级、高级
- 单词卡片展示（包含定义、例句、发音）
- 编辑和删除功能

#### 4. **Settings（设置）**
- 显示设置
  - 字体大小选择（小、普通、大）
  - 主题选择（浅色、深色、系统）
  - 每页词汇数量调整
- 学习偏好
  - 显示发音
  - 高亮新单词
  - 每日提醒
- 数据管理
  - 导出/导入词汇
  - 重置数据
- 关于信息

### ❌ 暂未实现的功能

- ❌ 用户登录/注册/账户系统
- ❌ 支付功能
- ❌ 云端同步
- ❌ PDF/EPUB 导入
- ❌ OCR 识别
- ❌ 雅思题库

## 技术栈

- **框架**：React 18
- **语言**：TypeScript
- **构建工具**：Vite 8
- **样式**：Tailwind CSS 3
- **路由**：React Router DOM
- **包管理**：npm

## 项目结构

```
src/
├── components/          # React 组件
│   └── Layout.tsx      # 主布局（导航和页面框架）
├── pages/              # 页面
│   ├── Dashboard.tsx   # 首页
│   ├── Reader.tsx      # 阅读器（三栏布局）
│   ├── Vocabulary.tsx  # 生词本
│   └── Settings.tsx    # 设置
├── types/              # TypeScript 类型定义
│   └── index.ts
├── mocks/              # Mock 数据
│   └── data.ts         # 示例文章和词汇数据
├── App.tsx             # 应用入口和路由配置
├── main.tsx            # React 应用挂载点
└── index.css           # 全局样式（Tailwind）
```

## Mock 数据

项目包含预置的 Mock 数据：

### 文章
- The Future of Artificial Intelligence
- Climate Change and Global Warming
- The Psychology of Learning

### 词汇示例
- unprecedented（高级）
- mitigate（高级）
- algorithm（中级）
- nuance（中级）
- robust（中级）

## 快速开始

### 安装

```bash
# 项目依赖已安装，如需重新安装：
npm install
```

### 开发

```bash
# 启动开发服务器（http://localhost:5173/）
npm run dev
```

访问 `http://localhost:5173/` 查看应用。

### 构建

```bash
# 生成用于生产的构建
npm run build
```

生成文件位于 `dist/` 目录。

### 预览生产构建

```bash
# 在本地预览生产构建
npm run preview
```

## 使用指南

### 阅读文章
1. 点击导航栏的 "Reader"
2. 在左栏选择文章
3. 中栏显示文章内容，点击**高亮单词**可查看定义
4. 右栏显示单词详情和 AI 助手

### 管理词汇
1. 点击导航栏的 "Vocabulary"
2. 使用搜索框查找单词
3. 使用排序和过滤选项组织词汇
4. 点击编辑或删除按钮修改词汇

### 自定义设置
1. 点击导航栏的 "Settings"
2. 调整显示设置（字体、主题、布局）
3. 配置学习偏好
4. 点击 "Save Settings" 保存

## 样式特点

- 🎨 现代化深浅色主题支持
- 📱 响应式设计
- ♿ 语义化 HTML，辅助功能友好
- 🚀 Tailwind CSS 原子化样式

## 下一步开发计划

1. **后端集成**
   - 用户认证系统
   - 数据持久化（数据库）
   - 云端同步

2. **功能扩展**
   - 文件导入（PDF/EPUB/TXT）
   - 更多文章源集成
   - 单词复习算法（SRS）
   - 学习统计和进度追踪

3. **AI 功能**
   - 集成 AI 辅导（OpenAI/Claude API）
   - 自动生成例句和解释
   - 个性化学习建议

4. **社交功能**
   - 用户排行榜
   - 分享学习进度
   - 学习小组

5. **移动端**
   - React Native 或 PWA 应用
   - 离线阅读支持

## 许可证

MIT

## 联系方式

有问题或建议？欢迎提出！
```
