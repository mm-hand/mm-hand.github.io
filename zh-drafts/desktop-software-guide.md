# 桌面软件指南

手部控制台跑在一台 Linux 电脑的浏览器里，用 USB 连着左手。按你要做的事挑一节看就行。

| 章节 | 什么时候看 |
| --- | --- |
| [1. 连接并测试](#1-连接并测试) | 装控制台、连 P4、让一个关节动起来。 |
| [2. 校准](#2-校准) | 核对电机 ID 和触觉模块位置，做校准，或者恢复已有校准。 |
| [3. 相机与手套遥操作](#3-相机与手套遥操作) | 用相机或 MANUS 手套带着已经测过的手动。 |
| [4. AgileX 机械臂 + PICO](#4-agilex-机械臂--pico) | 用 PICO 操作 AgileX Nero 机械臂。 |
| [5. 参考](#5-参考) | 查连接问题、看记录文件、核对版本。 |

---

## 1. 连接并测试

**这一节做完，你会得到一只可以用软件控制单关节的手。**

**开始前**

- 装配完成的左手，以及它的电源。
- 一根 USB 数据线。
- 一台装好 Ubuntu 24.04 的电脑。

**版本要求：** 手的 P4 和 S3 固件要对得上核心版本 `2086495`。Feetech 舵机固件要 `3.10` 或更新。

### 1.1 装一次就行

打开终端，依次执行。下面的命令会把核心软件放在你的主目录下。

```bash
sudo apt update
sudo apt install -y git usbutils python3.12-venv libegl1 libopengl0
cd ~
git clone https://github.com/mm-hand/mmhand-core-software.git
cd ~/mmhand-core-software
git checkout 2086495
git rev-parse --short HEAD
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r desktop/requirements.txt pillow scipy
python -c "import serial, numpy, cv2, nicegui, PIL, scipy; print('Python deps OK')"
sudo usermod -aG dialout "$USER"
```

**应该看到：**

- 版本号以 `2086495` 开头。
- 打印出 `Python deps OK`。

然后注销 Ubuntu 再登录。开新终端跑 `id -nG`，确认输出里有 `dialout`。

### 1.2 打开控制台并连接 P4

```bash
cd ~/mmhand-core-software
source .venv/bin/activate
python run.py --no-ros2
```

终端会打印一个地址，用浏览器打开。**终端别关。**

**应该看到：** 页面标题是 `MM-Hand Console`。没连设备时，状态徽章显示 `UNKNOWN`（图 3）。

顶栏从左到右：① P4 设备与 `Connect` ② S3 设备与 `Connect` ③ 掌心相机与 `Connect` ④ `Errors` ⑤ `Save Data` ⑥ `STOP`。

**操作步骤：**

1. 先扶住手，手指范围内别放东西，找到 `■ STOP`。给手上电，电脑接到 P4 的 **原生 USB** 口。
2. 顶栏选中 P4 串口设备，点它的 `Connect`。
   **应该看到：** 按钮变成 `Disconnect`，`Online · Rx age` 开始刷新。
   如果一直是空的或者不更新，看[5.1 连接与运动](#51-连接与运动)。
3. 检查校准状态。新手、换过腱绳或电机、没有校准、警告没消，都先去做[2. 校准](#2-校准)再启用控制。已经有可信校准的手，确认被测关节显示 `READY`，反馈是活的。

### 1.3 让一个关节动一下，再停下

**这一步只动一个关节。** 别一次启用整只手。

（图 7）是反馈控制页的一个关节行，其他关节长得一样。

界面上这些编号先认一下：① `ENABLE Selected` ② `ENABLE All` ③ `Send Selected` ④ `ROS2 INPUT` ⑤ 关节复选框 ⑥ 每关节读数（`Enc`、`Current`、`ROS2 Target`、`Raw`、`Control ABS`）⑦ 目标角度输入框和滑块（松开滑块就发送）⑧ `Send` ⑨ `Min`/`Max` 范围。

1. 打开 `Control → Feedback Control`。勾**一个**关节（⑤），点 `ENABLE Selected`（①）。
   **应该看到：** 这一行显示 `ENABLED`，模式是 `FEEDBACK`，手保持当前姿态。
2. 读 `Current`（⑥），这是实测角度，单位是度。在行的 `Min`/`Max`（⑨）范围内填一个接近的角度到 `Target (°)`（⑦），点这一行的 `Send`（⑧）。滑块松开也会发送。
   **应该看到：** 关节平稳移动，`Current` 靠近目标。
3. 动作不对、反馈不更新、出现故障，立刻点 `■ STOP`，再看 `Errors`。
4. 测试结束点 `■ STOP`。
   **应该看到：** 运动停止，停止状态锁住。

做完在终端按 `Ctrl+C`，然后给手断电。**只关浏览器不会停掉控制台。**

下一步想用相机或手套带手，看[3. 相机与手套遥操作](#3-相机与手套遥操作)。

---

## 2. 校准

**什么时候要校准：** 新手、换过电机、动过腱绳、校准丢了。

**开始前：** P4 已连接、手已扶稳、控制台空闲。

如果这只手有匹配的、已验证的校准包，直接看[2.6 恢复已有校准](#26-恢复已有校准)。

新装或修过的手，先按需核对[2.1 电机 ID](#21-电机-id-与重编号)和[2.2 触觉模块位置](#22-触觉传感器-id-与映射)，再采关节端点。两项都验过，就直接去[2.3 采集关节端点](#23-采集关节端点)。

### 2.1 电机 ID 与重编号

重编号改的是 Feetech 舵机地址。**动手前先认出是哪个电机**，靠下面固定的关节与腱绳对应关系。

**什么时候要查 ID：**

- 换过或重接过舵机。
- 扫描不到 27 个舵机。
- 有电机不见。
- 上次重编号中途断了。

先认这几个词：

| 词 | 含义 | 在哪看 |
| --- | --- | --- |
| 关节 `J00`–`J20` | 一个受控自由度。整只手 21 个。 | 校准和控制页的行、Plot |
| 电机 `M00`–`M26` | 产品电机通道和腱绳方向。整只手 27 个。外展/内收和拇指 CMC 各用两个电机。关节绑定是固定的。 | Motor Calibration、Direct Control、Diagnostics、CSV |
| Servo ID | 舵机总线上的 Feetech 地址，0–252。`M00`–`M26` 的目标是 ID 0–26。 | Renumber Motor 里的 `Current ID`、`New ID` |
| BUS0–BUS3 | 四条 1 Mbaud 舵机 UART 总线。P4 启动时自己发现每个舵机在哪条总线上。总线不属于产品电机映射。 | 扫描后的 `BUS` 列、Diagnostics routes、电机固件警告 |
| 装配目标 ID | 软件里关节电机图上的数字。产品绑定时等于电机号 M。 | 图 17 |

**关键规则：** 电机只有在目标 ID 0–26 上应答时才会被控制。维护对话框允许填到 252，但 26 以上不在产品的控制映射里。一只有效的手，是 27 个舵机分别挂在 27 个目标 ID 上。

（图 16）是 `Settings → Renumber Motor` 的界面。（图 17）是关节电机编号图，图里的数字就是装配目标 ID，腱绳标签把它们对到关节。这张图不显示 BUS 号。

**关节与电机对应表：**

| 关节 | 电机 | 手指 | 腱绳 / 功能 | 目标舵机 ID |
| --- | --- | --- | --- | --- |
| `J00` | `M00`, `M01` | 小指 | AA 桡侧、AA 尺侧 | 0, 1 |
| `J01` | `M02` | 小指 | MCP-FE | 2 |
| `J02` | `M03` | 小指 | PIP | 3 |
| `J03` | `M04` | 小指 | DIP | 4 |
| `J04` | `M05`, `M06` | 无名指 | AA 桡侧、AA 尺侧 | 5, 6 |
| `J05` | `M07` | 无名指 | MCP-FE | 7 |
| `J06` | `M08` | 无名指 | PIP | 8 |
| `J07` | `M09` | 无名指 | DIP | 9 |
| `J08` | `M10`, `M11` | 中指 | AA 桡侧、AA 尺侧 | 10, 11 |
| `J09` | `M12` | 中指 | MCP-FE | 12 |
| `J10` | `M13` | 中指 | PIP | 13 |
| `J11` | `M14` | 中指 | DIP | 14 |
| `J12` | `M15`, `M16` | 食指 | AA 桡侧、AA 尺侧 | 15, 16 |
| `J13` | `M17` | 食指 | MCP-FE | 17 |
| `J14` | `M18` | 食指 | PIP | 18 |
| `J15` | `M19` | 食指 | DIP | 19 |
| `J16` | `M20`, `M21` | 拇指 | AA 腱绳对 | 20, 21 |
| `J17` | `M22` | 拇指 | MCP-FE | 22 |
| `J18` | `M23` | 拇指 | PIP | 23 |
| `J19` | `M24` | 拇指 | DIP | 24 |
| `J20` | `M25`, `M26` | 拇指 | CMC 腱绳对 | 25, 26 |

**BUS 不固定。** 软件里没有写死总线分配。P4 启动时扫四条总线自己学，所以 BUS 号取决于你这只手的线束。

三个地方能读到 BUS 号：扫描后的 `BUS` 列、`Diagnostics → Routes`、电机固件警告（比如 `M02 / BUS0 / ID2`）。**把你手里这 27 个 BUS 值记下来**，图 17 里没有它。

**识别并分配 ID**

1. **准备手。** 扶稳手，清空行程。上电，连 P4，等 `Online · Rx age` 开始变。打开 `Settings → Renumber Motor`。
   **应该看到：** 两个 `Scan` 按钮可点，状态行不再提示连接 P4。
2. **快扫。** 点 `Scan (0–30)`。
   **应该看到：** 进度走到 `124/124`，然后 `Found 27 servos.`；出现 27 行，含 `BUS`、`Current ID`、`New ID`、`Buzz`。
3. **需要时全扫。** 少电机、怀疑 ID 大于 30、或者扫到 `253`，就点 `Scan (0–253)`。
   **应该看到：** 进度走到 `1016/1016`。每个有应答的 BUS/ID 出一行。多个电机共用同一地址时可能并成一行。
4. **一次认一个电机。** 长按某一行的 `Buzz`，看着手。
   **应该看到：** 这个舵机朝松腱绳方向转约 `11.25°` 再回来，其他舵机不动。对照图 17 和上面的表，写清它是哪个关节、哪根腱绳。
5. **拆开重复 ID。** 一条 `Buzz` 让不止一个舵机同时动，就把这个 BUS/ID 当疑似重复。**改接线之前先断电。** 分开认出每个舵机，分别扫描、分别分配正确 ID。全部装回去之前再断一次电，然后重扫。
6. **填目标 ID。** 每一行的 `New ID` 填这个物理电机对应的 M 号。
   **应该看到：** 目标是 0–26，每个号只用一次，27 行都有值。
7. **执行重编号。** 点 `Renumber All`。
   **应该看到：** 状态显示 `Renumbering step i/n: BUSb IDold → IDnew`，最后是 `Motor IDs verified`。
8. **重扫确认。** 再点 `Scan (0–30)`。
   **应该看到：** `Found 27 servos.`；目标 ID 0–26 每个一行；没有重复 BUS/ID；没有缺失或多余的舵机。
9. **再校准。** 见下面的警告。

**几条硬规则：**

- 新 ID 必须是 0–252 的整数，四条总线内唯一。别的总线上已经用过的目标会被拒绝。
- `253` 是交换 ID 时用的临时地址，**不要分配给电机**。
- P4 固件要支持 ID 维护协议，而且不能被别的占用方控制或停在别的状态。握手失败通常是控制台和 P4 固件版本不一致。
- `Buzz` 会让舵机真的动。手和线缆让开；松手后当前脉冲会走完。BUS 和 ID 都相同的舵机会一起动。
- 重编号失败，或者过程中控制台丢了 P4：断电、重连、先跑 `Scan (0–253)`，再动别的。

> **改过 ID 要重新校准。** 改 ID 会让这个电机原来的校准和坐标基准失效。做电机扫掠之前，先确认保存的手动关节端点仍然有效，再对受影响的关节跑一次[2.5 电机扫掠](#25-跑电机扫掠)，重测单关节。

### 2.2 触觉传感器 ID 与映射

控制台把 15 个触觉模块映射到左手：5 根手指，每根 3 个模块。`2086495` 这版里，用 `Plot → Hand` 认模块、核对位置。**桌面控制台没有改触觉 ID 的界面。**

**编号规则：所有手指都一样，指尖 0，远节指腹 1，近节指腹 2。**

| 位置 | 编号 | 常用缩写 |
| --- | ---: | --- |
| 指尖 | 0 | T |
| 远节指腹 | 1 | D |
| 近节指腹 | 2 | P |

小指、无名指、中指、食指、拇指，五根手指都用这套 0/1/2。

> **别当成整只手连号。** 编号是每根手指内部从 0 开始，不是小指 0–2、无名指 3–5 这样往下排。拇指指尖还是 0，不是 12。

完整的触觉 CSV 里，同一个模块用 `finger_name` 和 `sensor_index` 标识。`sensor_index` 就是上面的编号：0 = 指尖、1 = 远节指腹、2 = 近节指腹。

用到的模型：指尖 `DP-S2015-Elite PXSR-STDDP03G`（52 个测点），指腹 `IP-S1610-Elite PXSR-STDIP03B`（每个 25 个测点）。

**测一遍反馈，确认模块没装错位置：**

1. 先别开运动，打开 `Plot → Hand`。用桌面 S3 USB 连接的话，点 `S3` 的 `Connect`，确认 `Rx age` 会更新。
2. 一次只碰一个模块。从拇指或小指的指尖（编号 0）开始，再碰它的远节指腹（1）和近节指腹（2），然后换下一根手指。
   **应该看到：** 力箭头出现在对应的手指和指节上。有合法 FULL 数据时，还会显示逐点颜色和热力图。
3. 要留证据，在 `Save Data` 里勾上 `05_tactile_full`，在 FULL 数据可用时一个一个重碰。到 CSV 里看对应的 `finger_name` 和 `sensor_index` 行的力值有没有变化。summary CSV 给的是每根手指的读数。

（图 18）是掌侧示意图，用它对照位置。

**对不上时：**

| 看到什么 | 查什么 |
| --- | --- |
| 全部显示 `NONE`，或者哪根手指都不响应 | 查 S3 供电和传感器连接；用桌面 S3 就查 USB 链路，走 P4 中继就查 S3 到 P4 的链路。 |
| 只有 `SUMMARY`，没有热力图 | summary 只能力显示箭头。逐点颜色和热力图需要合法的 FULL 数据。桌面 S3 和 P4 中继都能传 FULL。 |
| 单个模块不响应 | 和相邻模块对比，再查这个模块和它的接线。 |
| 响应出现在错误的手指或指节 | 记下碰的位置和响应出的编号，对照板子和接线图核线束和模块位置。 |
| 响应时有时无 | 查供电和线缆。summary CSV 里有整帧丢失、CRC 和序号不匹配的计数。 |

### 2.3 采集关节端点

（图 4）是关节校准页，图中展开的是拇指组，其他手指布局一样。

界面编号：① 工具条（`Load` / `Clear Manual` / `Release tendons`）② `Manual` 计数 ③ 手指组复选框 ④ 关节行（复选框、关节名、`UNKNOWN`、`Raw`）⑤ `Manual Min` 与 `Set Min` ⑥ `Manual Max` 与 `Set Max` ⑦ 手动行程、URDF 行程和 JSON 状态。

1. 打开 `Calibration → Joint Calibration`。**一次只做一个关节。** 用手轻轻带动它，确认 `Raw` 会变。读数不动就先查编码器或接线，别急着采。
2. 把关节摆到 URDF 最小角对应的实际姿态，点那一行的 `Set Min`。再摆到最大角对应的姿态，点 `Set Max`。**到机械限位就停。**
   拿不准端点方向时（尤其是拇指旋转和左右摆），先确认这只手的关节朝向再保存。
3. 控制台会检查端点顺序，两个端点相等或反了会被拒绝。采失败就重新摆这两个姿态再做这个关节。
   已经有端点对时，把 `Manual Span` 和 `URDF Span` 比一下。行里出现 `OFFSET`，先把这个差解决掉再跑电机扫掠。
4. **应该看到：** 每行采完显示已保存端点。一直做到 `Manual: 21/21`。

`Release Tendons` 留给维护用。它会带动机构，并复位电机校准和多圈基准。

### 2.4 精修指尖接触（可选）

标准端点校准做完，可以直接去[2.5](#25-跑电机扫掠)。要做双触觉精修，先把 S3 传感器桥接到桌面，确认 `Rx age` 在更新。

（图 5）是接触校准页。界面编号：① 触觉置零 ② 开始/停止/删除记录 ③ 求解/保存/清除 ④ 修正选项 ⑤ 前置条件 ⑥ 已记录样本 ⑦ 三维姿态预览。

1. 打开 `Calibration → Contact Calibration`。指尖不受力时点 `Tactile sensor force zeroing`，再点 `Start recording`，保持不动约两秒。
   **应该看到：** 双触觉数据出现。
2. 让两个指尖传感器面互相贴住滑约 `1 cm`，然后抬起。
   **应该看到：** `Trajectory N captured`。点 `Stop recording`。
3. 选 `Encoder correction (k/b)`，点 `Solve`。出现 `Fit complete` 后点 `Save Contact Calibration`。跑一次电机扫掠把修正应用上去。

### 2.5 跑电机扫掠

（图 6）是电机校准页。界面编号：① `Load Joint & Motor Calibration` ② `Calibrate Selected` / `Calibrate All` ③ 已选数量 ④ 手指组和关节复选框 ⑤ `Motor` / `ABS` / `Load` 表 ⑥ 自动 Min/Max/Span 加 ABS 限位、`Return offset`、`Travel shortfall`。

1. 确认 P4 在线且空闲，`Manual: 21/21` 已完成，控制参数显示 `APPLIED`。
2. 手周围清空，`■ STOP` 放在手边。打开 `Calibration → Motor Calibration`，选要校的关节，点 `Calibrate Selected`。整只手可以用 `Calibrate All`。
3. **应该看到：** 被校关节变成 `READY`。整只手要 `READY 21/21`、`Motor multi-turn position: KNOWN`，没有 `FAILED` 行。有失败关节，打开 `Errors` 处理完再继续。
4. 把 `calibration_bundle.mmcal.json` 备份到仓库外面。它的默认目录是 `desktop/resources/config`。然后回到[1.3](#13-让一个关节动一下再停下) 复测。

### 2.6 恢复已有校准

1. P4 空闲时点 `Load Joint & Motor Calibration`，选这只手的 `.mmcal.json`。
2. 看清校验和适用范围，点 `Load to P4`。
3. 回到运动测试之前，先核对恢复后的关节状态。

原来的校准包会被复制到数据目录下的 `backups/`。

---

## 3. 相机与手套遥操作

**先决条件：** 左手已经通过单关节测试。

跟踪可以先在浏览器里预览，觉得没问题再让它控制实体手。

### 3.1 装跟踪软件

1. 装 [Miniforge for Linux](https://github.com/conda-forge/miniforge#install)，初始化 Bash，重开终端。确认 `mamba --version` 能跑。
2. 拉代码并建环境：

```bash
sudo apt update
sudo apt install -y git git-lfs g++ make wget
git lfs install
cd ~
git clone https://github.com/mm-hand/mmhand-teleop.git
cd ~/mmhand-teleop
git checkout ac96173
git lfs pull
mamba env create -f environment.yml
conda activate mmhand
```

如果你拿到的是 11 月 19 日的可运行包，解压到 `~/mmhand-teleop`，在那个目录里跑最后两条命令即可。图 1 和图 2 来自那个包。后来的版本把掌心相机放进了核心控制台。

**按你的输入设备多装一步：**

| 输入 | 怎么做 |
| --- | --- |
| RGB 相机（MediaPipe，CPU） | 跑下面的 MediaPipe 命令。用 D435 就选 RGB 采集节点。 |
| NVIDIA GPU（WiLoR） | `python -m pip install -r input/wilor/requirements.txt`，确认 `python -c "import onnxruntime as o; print(o.get_available_providers())"` 里出现 `CUDAExecutionProvider`。 |
| MANUS 手套 | 先有授权的 MANUS Core SDK，跑 `make -C input/manus/assets`，再跑 `python -m input.manus.calibration --side left`，按提示完成手套校准。 |

MediaPipe 的命令：

```bash
cd ~/mmhand-teleop
mkdir -p input/mediapipe/assets
test -s input/mediapipe/assets/hand_landmarker.task || wget -O input/mediapipe/assets/hand_landmarker.task https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task
python -m pip install --no-deps -r input/mediapipe/requirements.txt
python -c "import mediapipe; print('MediaPipe OK')"
```

### 3.2 先预览左手

```bash
cd ~/mmhand-teleop
conda activate mmhand
python track.py --no-ros
```

#### 3.2.1 接上跟踪输入

打开终端打印的地址。在 `Input` 里选 `mediapipe`、`wilor` 或 `manus`。用相机跟踪就在 `Camera` 里选 RGB 相机。点 `Connect`，把左手掌对着相机，或者动一动已经校准的左手套。

（图 1）是跟踪控制台。界面编号：① `Input` ② `Camera` ③ `Connect`/`Disconnect` ④ 掌心相机 ⑤ `Palm Connect` ⑥ ROS 输出 ⑦ 状态栏 ⑧ 手势相机 ⑨ MMHand 掌心立体 ⑩ 输入手 ⑪ 重定向后的 MMHand。

#### 3.2.2 确认左手跟踪正常

**应该看到：** 输入手和重定向模型跟着你的左手动。用 MediaPipe 时，相机画面里有 21 点骨架（图 2）。

跟踪正常后，在跟踪终端按 `Ctrl+C`。

### 3.3 用手带实体手

**准备两个终端，用两套 Python 环境，别混。** 之前手动测试的控制台还开着的话，先按 `■ STOP` 并退出它的进程。

**终端 1：核心控制台。** 先装好 ROS 2 Jazzy 并配好 apt 源，然后一次性建一个带 ROS 的核心环境：

```bash
sudo apt install ros-jazzy-ros-base ros-jazzy-rmw-cyclonedds-cpp ros-jazzy-std-msgs
cd ~/mmhand-core-software
source /opt/ros/jazzy/setup.bash
python3.12 -m venv --system-site-packages .venv-ros
source .venv-ros/bin/activate
python -m pip install -r desktop/requirements.txt pillow scipy
```

以后每次开会前跑：

```bash
cd ~/mmhand-core-software
source /opt/ros/jazzy/setup.bash
source .venv-ros/bin/activate
export RMW_IMPLEMENTATION=rmw_cyclonedds_cpp
python -c "import rclpy, std_msgs"
python run.py
```

**终端 2：跟踪。**

```bash
cd ~/mmhand-teleop
conda activate mmhand
python track.py
```

**然后按顺序做：**

1. 打开两个终端各自打印的地址。在核心控制台里连 P4；在跟踪控制台里重连输入，确认跟踪和 ROS 输出都正常。
   **两个终端必须在同一个 ROS 域和同一个 RMW 实现下。**
2. 扶好手，清空运动范围，确认输入姿态和手的姿态差不多。在 `Control → Feedback Control` 里选一个已校准关节，点 `ENABLE Selected`，然后小幅移动输入。
   **应该看到：** 输入一动 `ROS2 Target` 就变，`Current` 跟上去。
3. 这两项有一项不对，立刻按 `■ STOP`，然后看[5.2 ROS 2](#52-ros-2)。
4. 结束：核心控制台按 `■ STOP`，两个终端都按 `Ctrl+C`，断电。

**停过之后想继续：** 确认工作空间，重新选关节、启用，再慢慢动。

---

## 4. AgileX 机械臂 + PICO

**这一节用于：** AgileX Nero 机械臂 + PICO 4 Ultra，每条臂一个 USB-CAN 通道。

机械臂控制台独立于手工作。截图是 11 月 19 日交付版本在仿真里的样子。

### 4.1 准备机械臂控制台

在 Ubuntu 24.04 上，进入解压后的机械臂软件目录（里面要有 `setup.py`、`requirements.txt` 和 `third_party/pyAgxArm`）。用带 `Power Port Facing` 设置、并且头显 APK 对得上的那个版本。

```bash
sudo apt update
sudo apt install -y git build-essential python3.12-dev python3.12-venv adb usbutils can-utils libusb-1.0-0
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip install -e ./third_party/pyAgxArm
python setup.py build_ext --inplace
```

**应该看到：** `IK OK`。

打开头显的 USB 调试，插上，在头显里接受授权提示，然后：

```bash
adb devices
adb install -r apk/generated_apk/pico_head_relative_pose.apk
ip -details link show type can
```

**应该看到：** ADB 把头显列成 `device`，APK 安装显示 `Success`，每个接上的适配器都有 CAN 接口。

`can0` 存在但没起来、机械臂已停的情况下，开控制台前先配：

```bash
sudo ip link set can0 down
sudo ip link set can0 type can bitrate 1000000
sudo ip link set can0 up
ip -details link show can0
```

确认状态是 `UP`，`bitrate 1000000`。接口名按实际接的那一侧换。

然后在项目目录里、环境激活的状态下跑 `python run.py`，打开终端打印的地址。

### 4.2 让仿真基座和实物对得上

（图 11）是机械臂控制台：① `Connect Arms` ② ROS 2 输出 ③ `STOP` ④ 标签页 ⑤ 状态栏 ⑥ 图例 ⑦ `System Log`。

1. 点 `STOP`。
   **应该看到：** `System: STOPPED`，出现 `Start` 按钮。
2. 进 `Settings`，核对所连那一侧的 `Startup Pose`。把 `Power Port Facing` 设成和实物基座一致：按（图 13）选 `Front` 或 `Down`。其他安装方式请用已验证的基座坐标。
3. 点 `Apply`。
   **应该看到：** `Settings applied`。在 `Arm Simulation` 里确认品红标记和实物电源口位置一致，再去连接。

（图 12）是设置页：① `Startup Pose` ② `Base Frames` ③ `Power Port Facing` ④ `Apply` ⑤ `Restore Defaults`。

### 4.3 连接、跟随、停止

（图 14）是连接页：① 机械臂列表行 ② 通道 ③ `Connect`/`Disconnect` ④ `Close`。

1. 扶好机械臂，清空它启动时的整条路径，硬件急停放在手边。**`Connect Arms` 会直接启用实体机械臂。** 选有线的那一侧和它的 CAN 通道，然后连接。
2. 点 `Start`，确认实物和仿真的基座一致，在对话框里确认。机械臂会走到启动姿态。
   **应该看到：** `STARTUP → ALIGNING → TELEOP`。
3. 慢慢动控制器，看实体臂和仿真臂是不是同方向动。反馈一卡就停。

（图 15）是启动对话框：① 提示文字 ② `Cancel` ③ `Start`。

> **停止不等于断电。** 按 `STOP` 只是停止跟随，机械臂仍然带力保持。退出进程（`Ctrl+C`）之前先扶住机械臂，再按设备断电流程走。只点 `Disconnect` 不能保证扭矩已经卸掉。

CAN 通道或头显连不上，看[5.3 机械臂与头显](#53-机械臂与头显)。

---

## 5. 参考

### 5.1 连接与运动

| 看到什么 | 查什么 |
| --- | --- |
| 找不到 P4 设备 | 跑 `lsusb` 和 `ls /dev/ttyACM*`。原生 USB 口报 `303a:1001`；`1a86:55d3` 是 CH343 烧录口。查数据线和 `dialout` 组。 |
| 端口能开但一直是旧数据 | 确认 P4 供电、选对设备、线没问题。等 `Rx age` 开始变化再用。要是握手被拒，控制台和板子固件要同一版本。 |
| 某个关节 `Raw` 不动 | 先确认 P4 反馈是新的，再查对应的编码器、S3 传感器板和 S3–P4 CAN 链路。光有桌面 USB 链路不代表编码器正常。 |
| 校准或启用被拒 | 打开 `Errors` 和 `Diagnostics`。查在线/空闲状态、选中的关节、编码器实时反馈、参数是否已应用。跑扫掠前确认 `Manual: 21/21`。 |
| 出现 `OFFSET`、`WEAK RETURN`、`HIGH FRICTION`、`FAILED` | 查这个关节采到的姿态、装配、弹簧回位、腱绳走线和预紧。改完再重测这个关节。 |
| 点 `Send` 没反应 | 确认选中的行是 `ENABLED` 且在 `FEEDBACK` 模式。把 `Current` 和目标角度、限位对一下。碰撞、过载、反馈不新、工作空间告警，任何一种出现就停。 |
| 连接断了 | 重连，确认反馈是活的，重新选关节。确认手上的状态之后才能再启用。 |
| 相机找不到或被占用 | 选一个彩色 UVC 节点，从别的进程里释放它，刷新。掌心相机单独连接。 |
| 三维模型空白，或 STL 没有顶点 | 在跟踪仓库里跑 `git lfs pull`。确认 STL 里是网格数据，不是 LFS 指针。 |
| CPU 机器上 `ERROR · wilor` | 改用 `mediapipe`，接 RGB 相机。显示 `WAITING` 就看预览画面、光照和左手掌是否在视野内。 |

### 5.2 ROS 2

| 检查 | 期望结果 |
| --- | --- |
| 发布端有数据 | 跟踪环境里跑 `ros2 topic echo /mmhand/joint_angle_deg --once`，打印 21 个有限角度值，单位度，顺序 `J00`–`J20`。 |
| 订阅端收到了 | 核心控制台里，输入一动，已启用关节的 `ROS2 Target` 就更新，`Current` 显示实测响应。 |
| 核心侧没目标 | 查 `ROS2 INPUT`、关节启用状态、两个终端的 `ROS_DOMAIN_ID` 和 `RMW_IMPLEMENTATION`。确认每套 Python 环境里 `import rclpy, std_msgs` 都能过。 |

核心订阅 `/mmhand/joint_angle_deg`（`std_msgs/msg/Float32MultiArray`）。跟踪还会发 `/mmhand/keypoints`，用 WiLoR 或 MANUS 时另发 `/mmhand/finger_pad_directions`。

示例正弦发送器发的是**以 0° 为中心的绝对角度**，21 个通道全发。幅度设得小，也可能让手从当前姿态走出很大一步。第一次运动还是用手动流程。

### 5.3 机械臂与头显

| 看到什么 | 查什么 |
| --- | --- |
| `adb devices` 空的或 `unauthorized` | 查 USB 线和调试开关，在头显里接受提示。Linux 报权限错误就查 Android udev 规则和 `plugdev` 组。 |
| `PICO Input: WAITING` | 查 APK 对不对、头显是否唤醒、`System Log`。开控制台时要选真实 PICO 输入。演示模式也能通过 `Connect Arms` 启用实体臂。 |
| CAN 通道缺失、没起来或 `BUS-OFF` | 停下机械臂和进程，查 USB-CAN 适配器、驱动、供电、接线、终端电阻和波特率。每条臂用单独通道。 |
| 没有 `Start` 按钮，或者安装设置被拒 | 按 `STOP`，等 `STOPPED`。应用并确认设置后再开始。 |
| 跟随时反馈变旧 | 立刻按 `STOP`。查供电、线缆、适配器，再恢复。 |

### 5.4 记录与诊断

#### 5.4.1 看当前姿态和目标姿态

`Plot → Hand` 里灰色是当前姿态，浅绿是目标姿态。在顶栏连掌心相机能看到实时立体画面，连桌面 S3 桥能看到触觉叠图。`Plot → Curves` 显示选中关节的实测角和目标角。

（图 8）界面编号：① 颜色图例 ② `Reset view` ③ `Show target` ④ 反馈与触觉状态 ⑤ 当前姿态（灰）⑥ 掌心立体画面。

#### 5.4.2 选要记录的 CSV 表

记录由核心控制台启动。要改记录哪些表：点 `Stop Recording → Save Data`，勾选 CSV 表，再点 `Start Recording`。

**应该看到：** 按钮变成 `Stop Recording`。停止记录才会把文件写完。

（图 9）界面编号：① `Save Data` ② 对话框标题和说明 ③ CSV 表列表 ④ 可选的 `05_tactile_full` ⑤ `Cancel` ⑥ `Start Recording`。

文件写到 `logs/recordings_YYYYMMDD_HHMMSS_ffffff/`：

| 文件 | 内容 |
| --- | --- |
| `01_core_state.csv` | 模式、状态机、故障、校准状态、多圈 |
| `02_joint_feedback.csv` | 21 个关节：当前、慢速、目标、编码器原始、有效位、启用位 |
| `03_motor_feedback.csv` | 27 个电机：目标 ABS、实际、负载、速度、电流、电压、温度 |
| `04_tactile_summary.csv` | 每个手指模块的触觉摘要 |
| `05_tactile_full.csv` | 逐点触觉表（可选） |
| `06_operation_events.csv` | 操作和状态事件 |
| `07_teleop_input.csv` | ROS 2 输入帧和被拒原因 |
| `08_raw_frames.csv` | 原始协议帧，调试用 |

#### 5.4.3 看诊断

打开 `Settings → Diagnostics`，或者点状态徽章，能看到关节和电机计数、单条问题、操作历史。动作被拒绝的原因在 `Errors` 和 `System Log` 里。

（图 10）界面编号：① 电机、编码器、占用方、状态时间计数 ② 问题列表 ③ 选中问题详情 ④ 操作历史 ⑤ 任务运行时、路由、指纹、原始快照 ⑥ `System Log`。

> **两个会动手的维护按钮。** `Replay` 会把录好的 CSV 在选中的关节上播一遍，能带动实体手，用 `■ STOP` 停。`Direct Control` 按逻辑 ABS 计数直接驱动电机。`Initializing motor coordinates` 可能清掉已保存的电机校准。用这两组控制时，手要扶稳，行程内清空。

### 5.5 版本与文件

| 组件 | 覆盖版本 |
| --- | --- |
| 核心控制台与 P4/S3 固件 | `2086495`，协议 v11，参数 schema v8，校准包 v7 |
| 手部跟踪 | 2026 年 11 月 19 日可运行包，源码版本 `ac96173` |
| AgileX 机械臂控制台 | 2026 年 11 月 19 日交付版，含 `Power Port Facing` |

| 数据 | 默认位置 |
| --- | --- |
| 当前校准与备份 | `desktop/resources/config/calibration_bundle.mmcal.json`，备份在同目录的 `backups/`。可用 `MMHAND_DATA_DIR` 改数据目录。 |
| 核心会话与记录 | 核心仓库下的 `logs/session_*.log` 和 `logs/recordings_*/`。可用 `MMHAND_LOG_DIR` 改日志根目录。 |
| 机械臂设置与日志 | 机械臂项目下的 `settings.json` 和 `logs/control.log`。 |

每个控制台都会打印自己的本地浏览器地址。默认端口 `8080`，端口被占时会换。机械臂另外用 `9100` 收 PICO 输入，`9101` 走单客户端 IPC。

**关于截图：** 跟踪的图是真实会话，核心的图是离线截的，机械臂的图是仿真。这一版的整机硬件验收还没做完。
