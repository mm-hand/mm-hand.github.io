# MM-Hand 文档

这里有装配、软件和采购资料。不知道从哪开始，先看下面的表。

## 教程

| 文档 | 内容 |
| --- | --- |
| [装配指南](assembly-guide.md) | 从打印件装到能动的整只手，最后做验收测试。 |
| [桌面软件指南](desktop-software-guide.md) | 装软件、连手、校准、用相机或手套遥操作、接 AgileX 机械臂。 |
| [物料清单](bill-of-materials.md) | 一只手要买什么、多少钱、在哪买。 |

## 代码仓库

| 仓库 | 内容 |
| --- | --- |
| [mmhand-teleop](https://github.com/mm-hand/mmhand-teleop) | 动捕与遥操作。支持低成本相机，也支持 MANUS 手套。 |
| [mmhand-core-software](https://github.com/mm-hand/mmhand-core-software) | 核心软件。含固件和桌面控制台。 |
| [mmhand-structure](https://github.com/mm-hand/mmhand-structure) | MM-Hand 1.x 的机械结构。含 CAD 和打印文件。 |
| [mmhand-electronics](https://github.com/mm-hand/mmhand-electronics) | 电子硬件。含原理图、引脚定义和接线图。 |
| [mmhand-agilex-control](https://github.com/mm-hand/mmhand-agilex-control) | AgileX 机械臂控制。 |

## 先准备什么

动手装配之前，先把这三件事做完，后面会顺很多：

1. **打印件到手并清干净。** 见[装配指南第 2 章](assembly-guide.md#2-3d-打印)。
2. **物料齐了。** 按[物料清单](bill-of-materials.md)核对一遍数量。
3. **工具齐了。** 至少要有 PH000、PH00、PH0、PH1 十字批头，尖头镊子，尖嘴钳，斜口钳，热熔嵌件用的烙铁。

软件侧只有一台 Ubuntu 24.04 电脑、一根 USB 数据线，就能先做单关节测试，不需要 ROS。
