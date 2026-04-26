# 我该选哪个？

如果你想快速接入聚合站，优先看这两个：

- [Comfly](https://ai.comfly.chat)：OpenAI 兼容聚合站，适合统一配置 `Chat / Image / Video / Music`
- [TimeAI](https://timeai.chat/)：另一套 OpenAI 兼容聚合站，用法和 Comfly 类似，主要靠切换模型 ID 来区分不同能力

如果你想继续使用项目里原生适配过的图片接口，再看这几个：

- [PPIO](https://ppio.com/user/register?invited_by=WGY0DZ)：更偏国内用户，接入简单
- [fal](https://fal.ai)：偏海外，稳定但价格通常更高
- [KIE](https://kie.ai)：图片能力稳定，价格和体验都比较均衡
- [GRSAI](https://grsai.com)：价格低，但不同接入点差异较大

---

# 聚合站怎么配？

1. 打开设置页里的 `Chat` 或 `Image`
2. 点击上方的聚合站预设，例如 `Comfly` 或 `TimeAI`
3. 把平台提供的 `API Key` 填到对应的 `Global API Key`
4. 在模型卡片里填写平台要求的 `Model ID`
5. 如果某个模型需要单独地址或单独密钥，再在该模型卡片里覆盖

---

# 原生图片接口怎么配？

1. 打开对应平台官网并创建 API Key
2. 把密钥填到本项目设置里的对应供应商
3. 选择该供应商支持的模型
4. 开始生成
