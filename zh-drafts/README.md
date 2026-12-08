# MM-Hand 文档中文稿

这是现有英文文档的中文重写稿，供发布前审阅。内容与原英文页一致，写法按 [Google 技术文档风格指南](https://developers.google.com/style) 调整：短句、动作开头、一步一个动作、参数进表格。

## 文件

| 文件 | 对应英文页 |
| --- | --- |
| [index.md](index.md) | Docs 目录页 |
| [assembly-guide.md](assembly-guide.md) | Assembly Guide |
| [desktop-software-guide.md](desktop-software-guide.md) | Desktop Software Guide |
| [bill-of-materials.md](bill-of-materials.md) | Bill of Materials |
| [3d-printing-and-design-files.md](3d-printing-and-design-files.md) | 3D Printing & Design Files |

## 写作约定

- **图号沿用英文版**。例如「（图 34）」就是英文页的 Figure 34，图片本身不需要重做。
- **界面名称保留英文**，放在反引号里，例如 `ENABLE Selected`、`Set Min`。中文界面不存在的按钮不要意译，避免读者照着找不到。
- **数字、单位、型号、命令照抄**。包括 `0.15 mm`、`STS3215-12V`、`git checkout 2086495`。
- **警告放在动作之前**。只有会影响安全、损坏零件或导致返工的内容才写成警告。
- **每节开头一句「什么时候用这节」**，读者可以只挑需要的部分看。
- 每步尽量给一个可以核对的「应该看到」，而不是只写「正确操作」。

## 审阅时重点看

1. 有没有哪句把原文没说的原因补进去了（技术稿最怕这种）。
2. 按钮名、路径、参数有没有被顺手「翻译」掉。
3. 长段落是否还能再拆。目标是手机上一屏能看完一节。
