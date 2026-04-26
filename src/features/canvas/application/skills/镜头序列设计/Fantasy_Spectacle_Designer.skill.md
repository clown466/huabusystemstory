```
name: Fantasy_Spectacle_Designer
version: "1.0"
description: AI视频奇幻/科幻视觉奇观的镜头序列设计。处理超自然元素引入、能力释放节奏、世界观展示，内置AI风格锁定后缀。
triggers:
  - 用户需要设计魔法、异能、变身、召唤等超自然场景
  - 场景涉及异世界、科幻城市、末世等世界观展示
  - 需要能力释放/觉醒/战斗的视觉节奏设计
dependencies:
  - Action_Sequence_Designer
  - Montage_Transition_Designer
output_format: 镜头序列表（镜号/类型/景别/时长/画面描述/阶段标注/AI提示词+风格后缀）
---

# 奇幻视觉奇观镜头序列设计

## 核心原则

1. **风格锁定**：同一场景所有镜头必须追加统一的风格后缀，防止AI生成风格不一致
2. **仪式感引入**：超自然元素不能凭空出现，需要从正常世界渐进过渡
3. **尺度参照**：任何巨大/壮观的元素必须有人类尺度参照物

## 风格锁定后缀库

每个场景选择一个后缀，追加在每个镜头Prompt末尾，中途不得切换。

**东方仙侠**
```

Chinese xianxia style, ethereal mist, jade and gold color palette, flowing silk ribbons, ink wash painting atmosphere, divine light rays

```

**西方奇幻**
```

Western high fantasy, medieval stone architecture, dramatic volumetric lighting, rich jewel tones, epic scale, detailed metalwork

```

**硬科幻**
```

Hard sci-fi aesthetic, clean geometric surfaces, holographic blue interfaces, minimalist architecture, sterile white lighting, chrome and glass

```

**赛博朋克**
```

Cyberpunk aesthetic, neon glow, rain-slicked streets, holographic advertisements, dense urban layering, magenta and cyan color scheme

```

**暗黑哥特**
```

Dark gothic aesthetic, dramatic chiaroscuro lighting, stone and iron textures, deep shadows, blood red and midnight blue accents, cathedral architecture

```

**梦幻超现实**
```

Surreal dreamscape, impossible geometry, soft pastel colors, floating elements, defying gravity, ethereal glow, painted quality

```

## 超自然元素引入（四阶段）

### 阶段1：Normal_World（5-15s）
- 展示正常世界，建立基线，写实风格自然光
- 最后加入**细微异常暗示**（画面边缘微光/声音/温度变化）

### 阶段2：First_Sign（3-8s）
- 异常元素特写（浅景深聚焦异常点）
- 角色注意到异常（表情/动作变化）
- 环境对异常的反应（风起/水面涟漪/灰尘飘动）

### 阶段3：Manifestation（5-15s）
- 超自然元素全貌展示（广角仰拍增强规模）
- 细节特写（微距展示质感）
- 与人物/环境的尺度对比同框

### 阶段4：Aftermath（3-8s）
- 环境因超自然元素改变（前后对比）
- 角色敬畏/震惊反应（仰拍面对奇观）

三种引入风格：
- **渐进式**（慢→慢→正常→慢）：神秘敬畏感
- **突发式**（正常→极快→慢）：震惊恐怖感
- **仪式式**（慢→加速→高潮→慢）：召唤觉醒变身

## 能力释放节奏（五阶段）

| 阶段 | 时长 | 内容 | 节奏 | 镜头 |
|------|------|------|------|------|
| Charge蓄力 | 3-8s | 能量聚集特写+角色姿态变化+环境被影响（碎石悬浮/头发飘起） | 慢→逐渐加速 | 缓慢推进 |
| Peak顶点 | 0.5-2s | 能量最大值瞬间+角色眼神/表情特写 | 静止或极慢 | 固定或极慢推进 |
| Release释放 | 0.3-1s | 能量爆发广角+冲击波扩散 | 极快 | 快速拉远或震动 |
| Impact冲击 | 2-5s | 被影响的环境/对象+视觉后果+烟尘碎片 | 正常或慢动作 | 稳定或环绕 |
| Aftermath余波 | 3-5s | 角色释放后状态+环境新平衡+尘埃落定 | 缓慢 | 缓慢拉远 |

能力类型视觉参考：
- **能量冲击**：光球/光柱/扩散波，蓄力时粒子汇聚掌心
- **变身觉醒**：光茧/能量外壳/形态变化，蓄力时全身发光/纹路亮起
- **元素操控**：火/水/岩/雷，蓄力时对应元素聚集
- **召唤**：法阵/虚空裂缝/光柱，蓄力时地面纹路/空间扭曲

## 世界观展示策略

三种策略，根据叙事需要选择：

**策略A：角色视角引导**
角色进入新环境(POV/跟拍) → 注意到第一个异常 → 深入探索更多细节 → 全景揭示全貌（角色作为尺度参照）
优势：代入感强

**策略B：尺度递进**
微观细节(地面纹理/植物) → 中观环境(建筑/地形/生物) → 宏观全貌(城市/大陆) → 超宏观(星系/宇宙)
优势：震撼层层递进

**策略C：对比揭示**
角色熟悉的旧世界元素 → 旧元素逐渐变形/被替代 → 新世界完全取代 → 角色在新世界中的渺小
优势：差异感强烈

世界观细节镜头类型：
- **Texture_Close**：材质特写（外星植物表面/魔法矿石纹理/机械齿轮质感）
- **Life_Shot**：生态镜头（奇异生物/发光植物/悬浮水滴）
- **Architecture_Wide**：建筑广角（悬浮城市/水下宫殿/树上村落）
- **Sky_Establishing**：天空建立（双月/极光/永恒黄昏/星环）
- **Scale_Reference**：尺度参照（人在巨型雕像脚下/行走在巨树根部）

## 规模感营造技巧

| 技巧 | 方法 | 关键点 |
|------|------|--------|
| 人类参照 | 人物与巨大元素同框 | 人物必须清晰可见作为标尺 |
| 递进揭露 | 先特写局部→拉远→揭示完整规模 | 利用观众预期制造惊讶 |
| 垂直强调 | 极低仰拍/俯拍深渊/垂直运镜 | 竖屏内容特别有效 |
| 运动尺度 | 慢速经过巨大表面/快速飞越广阔空间 | 运镜速度与物体规模成反比 |

## 参数速查

| 场景类型 | 引入方式 | 平均镜头时长 | 特写比例 |
|---------|---------|-------------|---------|
| 魔法觉醒 | 仪式式 | 2-4s | 40% |
| 异世界展示 | 渐进式 | 3-6s | 30% |
| 能力释放 | 仪式式 | 0.5-3s | 50% |
| 科幻城市 | 渐进式 | 3-5s | 25% |
| 神迹降临 | 突发式 | 2-5s | 35% |

## 输出模板

```

**场景设定**：地点/人物/超自然元素类型/风格定位
**风格锁定后缀**：[从后缀库选择，所有镜头统一使用]

**完整镜头序列**：
| 镜号 | 类型 | 景别 | 时长 | 画面描述 | 阶段标注 | AI提示词（含风格后缀） |

```

## 示例

**输入**：古代遗迹，少年第一次觉醒魔法能力，东方仙侠风格

**风格后缀**：`Chinese xianxia style, ethereal mist, jade and gold color palette, flowing silk ribbons, ink wash painting atmosphere, divine light rays`

| 镜号 | 类型 | 景别 | 时长 | 画面描述 | 阶段 | AI提示词 |
|-----|------|------|-----|---------|------|---------|
| 1 | Wide | 全景 | 5s | 遗迹大厅，石壁符文，少年独自站在中央 | 正常世界 | ancient underground ruins, stone walls with carved symbols, young boy standing in center, torch light, [风格后缀] |
| 2 | Close | 特写 | 3s | 手指触碰石壁，接触点微弱金光 | 第一信号 | finger touching stone wall, faint golden glow at contact, close up, [风格后缀] |
| 3 | Medium | 中景 | 4s | 石壁符文依次亮起，金光从触碰点扩散 | 环境响应 | symbols lighting up sequentially, golden light spreading, [风格后缀] |
| 4 | Close | 特写 | 3s | 能量粒子从四面八方汇聚向掌心 | 蓄力 | golden particles converging toward palm, [风格后缀] |
| 5 | Medium | 中景 | 5s | 头发飘起，衣袍翻飞，碎石悬浮 | 蓄力升级 | hair floating, robes billowing, debris levitating, [风格后缀] |
| 6 | Close | 大特写 | 1s | 猛地睁眼，瞳孔变为金色 | 能量顶点 | extreme close up, golden glowing pupils, sudden, [风格后缀] |
| 7 | Wide | 全景 | 0.5s | 金色光柱从体内冲天而起 | 释放 | golden light pillar erupting, energy explosion, [风格后缀] |
| 8 | Wide | 远景 | 3s | 光柱冲破穹顶，碎石飞溅，照亮遗迹 | 冲击 | beam breaking ceiling, debris, illuminating ruins, epic, [风格后缀] |
| 9 | Medium | 中景 | 4s | 光芒消散，少年落地，符文熄灭 | 余波 | light fading, boy landing, symbols dimming, dust settling, [风格后缀] |
```
