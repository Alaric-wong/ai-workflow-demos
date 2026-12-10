// 弹窗：设置 + 触发当前页面筛选

const DEFAULT_JD = `岗位名称：跨境电商运营专员（亚马逊方向）
工作地点：佛山 | 薪资范围：15-22K

岗位职责：
1. 负责亚马逊店铺日常运营：Listing 优化、关键词监控、库存协同
2. 广告投放与数据监控，输出周报
3. 竞品与市场调研

任职要求（硬性条件）：
1. 大专及以上学历
2. 1-3 年跨境电商平台运营经验（亚马逊优先）
3. 英语读写能力（CET-4 及以上）
4. 熟练使用 Excel 做数据分析

加分项：
- 有月销 $3万+ 链接打造经验
- 熟悉 Helium 10 / 卖家精灵
- 小语种能力`;

const els = {
  mode: document.getElementById("mode"),
  apiKey: document.getElementById("apiKey"),
  jdText: document.getElementById("jdText"),
  runBtn: document.getElementById("runBtn"),
  saveBtn: document.getElementById("saveBtn"),
  status: document.getElementById("status")
};

async function load() {
  const cfg = await chrome.storage.local.get(["mode", "apiKey", "jdText"]);
  if (cfg.mode) els.mode.value = cfg.mode;
  if (cfg.apiKey) els.apiKey.value = cfg.apiKey;
  // JD 首次使用时预填演示 JD；用户改过则以存储为准
  els.jdText.value = cfg.jdText !== undefined ? cfg.jdText : DEFAULT_JD;
}

async function save() {
  await chrome.storage.local.set({
    mode: els.mode.value,
    apiKey: els.apiKey.value.trim(),
    jdText: els.jdText.value
  });
  els.status.textContent = "设置已保存";
  setTimeout(() => { els.status.textContent = ""; }, 1500);
}

async function run() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) {
    els.status.textContent = "找不到当前页面";
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: "RUN_FILTER",
      mode: els.mode.value === "offline" ? "offline" : undefined
    });
    window.close(); // 面板在页面上，弹窗即可关闭
  } catch (e) {
    els.status.textContent = "无法连接页面，请刷新后重试";
  }
}

els.saveBtn.addEventListener("click", save);
els.runBtn.addEventListener("click", run);
load();
