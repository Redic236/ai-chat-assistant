# AI 聊天助手

基于 React + TypeScript + Vite + Tailwind CSS 开发的 AI 聊天应用，调用智谱 AI（GLM）API 实现流式对话、多会话管理、角色切换、图片识别、语音输入等功能。

## ✨ 功能特性

- 💬 **流式对话** — AI 回答逐字显示，响应即时
- 🎭 **多角色切换** — 内置 6 个预设角色（编程/写作/翻译/心理/数据等）+ 自定义提示词
- 💾 **多会话管理** — 可同时进行多个话题对话，支持重命名、删除、导出
- 🖼️ **图片识别** — 上传图片，AI 可看图回答（基于 GLM-4V）
- 🎤 **语音输入** — 基于 Web Speech API 的中文语音识别
- 📝 **Markdown 渲染** — 支持代码高亮、列表、标题等富文本
- ✏️ **消息编辑** — 可编辑历史提问后重新发起对话
- 🗑️ **消息删除** — 单条消息可删除
- 📥 **导出对话** — 一键导出为 Markdown 文件
- ⌨️ **快捷键** — `Ctrl/Cmd+K` 新建会话、`Ctrl/Cmd+B` 切换侧栏、`Esc` 停止/关闭
- 📦 **本地持久化** — 对话历史自动保存到 LocalStorage

## 🛠️ 技术栈

- **框架**：React 19 + TypeScript + Vite 8
- **样式**：Tailwind CSS 4（Happy Hues 配色）
- **Markdown**：react-markdown + react-syntax-highlighter（按需加载语言包）
- **AI API**：智谱 AI GLM-4-Flash / GLM-4V-Flash
- **存储**：LocalStorage

## 🚀 快速开始

### 前置要求

- Node.js 18+
- 智谱 AI API Key（免费注册：[bigmodel.cn](https://open.bigmodel.cn)）

### 安装

```bash
# 克隆仓库
git clone <your-repo-url>
cd 01\ AI聊天助手

# 安装依赖
npm install

# 配置 API Key
cp .env.example .env
# 编辑 .env 文件，填入 VITE_ZHIPU_API_KEY=你的密钥

# 启动开发服务器
npx vite
```

默认访问 `http://localhost:5173`。

### 构建生产版本

```bash
npx vite build      # 构建产物输出到 dist/
npx vite preview    # 预览构建结果
```

## ⚠️ 安全说明

本项目为**纯前端**实现，API Key 会被打包进前端 bundle，任何访问页面的人都能从浏览器 DevTools 中看到。

- ✅ 适合：本地开发、学习演示、内部工具
- ❌ 不适合：公网部署、生产环境

若需上线使用，请增加后端代理层（BFF），前端仅调用自己的 API，由服务端持有密钥。

## 📁 项目结构

```
src/
├── types.ts                  # 类型定义
├── roles.ts                  # 角色预设和快捷建议
├── api.ts                    # 智谱 AI API 封装（流式）
├── storage.ts                # 持久化与导出工具
├── syntax.ts                 # 代码高亮语言注册
├── App.tsx
├── main.tsx
├── index.css
└── components/
    ├── ChatInterface.tsx     # 主容器
    ├── Sidebar.tsx           # 会话列表
    ├── MessageBubble.tsx     # 消息气泡
    ├── RoleSelector.tsx      # 角色选择器
    ├── VoiceInput.tsx        # 语音输入
    ├── ImageUpload.tsx       # 图片上传
    ├── ImageLightbox.tsx     # 图片大图预览
    ├── CopyButton.tsx        # 复制按钮
    ├── IconButton.tsx        # 图标按钮
    └── ErrorBoundary.tsx     # 错误边界
```

## 📜 License

MIT
