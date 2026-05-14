可以。以后这个项目我会按这个规则来指导你：

**每次 Codex 完成功能 / 修复后，必须做三件事：**

```text
1. 更新 docs 文档
2. 你手动验收并填写测试结果
3. Git 保存进度：commit，必要时 tag
```

## 以后给 Codex 的固定收尾要求

你之后每次发给 Codex 的 prompt，最后都加这一段：

```text
完成后请同步更新 docs 目录下的项目文档，不要只改代码。

需要检查并更新：
- docs/QUICK_START.md：如果新增/改变了使用方式、入口、快捷键、配置项，请更新。
- docs/READING_INTERFACE_GUIDE.md：如果改了 Reader、精读卡片、工具条、数据结构、交互流程，请更新。
- docs/COMPLETE_DELIVERY.md：如果完成了一个版本功能，请更新交付清单、核心功能、设计亮点和验证清单。
- docs/ROADMAP.md：如果版本进度变化，请更新当前版本状态和下一步计划。
- docs/TESTING.md：只更新测试项和验收标准，不要替我填写通过/失败结果；实际测试结果由我手动填写。
- docs/ALPHA_NOTES.md：追加本轮版本记录，包括完成内容、待观察问题、已知问题。

同时请在完成后运行：
npm.cmd run lint
npm.cmd run build

然后请给出：
1. 改动文件列表
2. docs 更新列表
3. lint/build 结果
4. 建议的 git commit message
5. 是否建议打 tag，以及 tag 名称

不要修改 dist。
不要提交 API Key。
```

## 你这次 v0.3.8 也应该这样要求

你可以在刚才那段 v0.3.8 prompt 最后追加：

```text
此外，本轮完成后必须更新 docs 文档并给出 Git 保存建议：

- 更新 QUICK_START.md：补充新的 Purpose / Depth 选择、一键排版、一键清空、Version / Last Updated。
- 更新 READING_INTERFACE_GUIDE.md：补充 formatter pipeline、section 保序规则、编辑器清空逻辑、Analysis Purpose / Output Depth 数据结构。
- 更新 COMPLETE_DELIVERY.md：追加 v0.3.8 完成内容和交付清单。
- 更新 ROADMAP.md：把 v0.3.8 标记为当前进行/完成版本，并更新下一步计划。
- 更新 TESTING.md：增加 v0.3.8 手动测试清单，但不要填写测试结果。
- 更新 ALPHA_NOTES.md：追加 v0.3.8 测试笔记模板。

完成后请运行：
npm.cmd run lint
npm.cmd run build

最后给我建议的 Git 操作：
git status
git add .
git commit -m "..."
git tag ...
```

## 你验收后我会让你手动填 TESTING

以后测试文档我不会让 Codex 代填“通过”。我会让你这样填：

```markdown
### v0.3.8 Formatter Stability 测试结果

- [ ] 粘贴完整样本文本后一键排版不丢内容
  - 结果：
  - 问题：

- [ ] section 顺序与粘贴顺序一致
  - 结果：
  - 问题：

- [ ] 保存后刷新顺序仍一致
  - 结果：
  - 问题：

- [ ] Reader 可清楚选择 Analysis Purpose / Output Depth
  - 结果：
  - 问题：
```

## Git 保存规则

以后每轮完成后你都按这个流程：

```powershell
git status
git add .
git commit -m "本轮版本说明"
git status
```

如果是重要版本，再打 tag：

```powershell
git tag v0.x.x-简短说明
git log --oneline --decorate -12
```

如果测试没通过，就不要打正式 tag，可以先提交修复分支或继续让 Codex 修。