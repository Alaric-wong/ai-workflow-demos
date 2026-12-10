// 只读内容脚本：读取页面候选人卡片 → 后台调 Dify → 结果叠加面板
// 铁律：本脚本只读 DOM、注入自己的面板，绝不点击、绝不发送、绝不模拟任何账号操作。

const SEP = "=====候选人分隔=====";

// ---------- 离线兜底结果（与样例 5 位候选人一致：1 推荐 / 2 待定 / 2 不推荐） ----------
const OFFLINE_RESULT = {
  sorted_results: [
    {
      name: "张晓雯", education: "本科（广东财经大学 · 市场营销）", years: 2,
      skills: ["英语CET-6", "Excel", "Helium 10", "卖家精灵"],
      highlights: ["单链接月销售额峰值 $4.2 万", "广告 ACOS 从 35% 优化至 22%", "自然排名进类目 Top 50"],
      concerns: ["现居深圳，需确认到岗时间"],
      match_score: 85, verdict: "推荐",
      reasons: ["有 2 年亚马逊运营经验且独立负责 3 个链接，满足“1-3 年经验”要求", "CET-6 + Helium 10/卖家精灵命中全部加分项", "期望 18-22K 在岗位薪资范围内"],
      suggested_action: "优先沟通，确认从深圳来佛山的到岗意愿"
    },
    {
      name: "陈志豪", education: "大专（电子商务）", years: 3,
      skills: ["英语CET-4", "亚马逊后台", "Shopify基础", "Excel基础"],
      highlights: ["3 年跨境电商运营（亚马逊+独立站）", "熟悉 FBA 发货与库存周转", "人在佛山"],
      concerns: ["广告投放缺乏系统的数据化优化方法", "仅管理 5 个 SKU，链接打造经验较浅"],
      match_score: 65, verdict: "待定",
      reasons: ["学历大专达标，3 年跨境经验符合“1-3 年”区间", "英语 CET-4 达硬性要求", "广告数据化能力偏弱，需面试确认可培养性"],
      suggested_action: "沟通时重点考察广告数据化优化的学习意愿"
    },
    {
      name: "林嘉怡", education: "本科（2025 届应届 · 国际经济与贸易）", years: 0.5,
      skills: ["英语CET-6", "Shopee后台", "泰语日常会话"],
      highlights: ["Shopee 站点 6 个月运营部实习", "自学亚马逊后台课程", "泰语小语种加分"],
      concerns: ["应届生，无 1-3 年独立运营经验", "跨境经验以实习为主"],
      match_score: 45, verdict: "待定",
      reasons: ["学历与英语达标，泰语为加分项", "但实习 6 个月与“1-3 年运营经验”硬性要求有差距", "期望薪资 7-9K，成本低、意愿强"],
      suggested_action: "若公司接受培养应届生可作为储备人选"
    },
    {
      name: "王鹏", education: "本科（工商管理）", years: 4,
      skills: ["直通车投放", "生意参谋", "Photoshop"],
      highlights: ["4 年国内电商运营", "年度店铺 GMV 约 800 万"],
      concerns: ["无跨境电商经验", "英语能力一般（无等级证书），不满足 CET-4 硬性要求"],
      match_score: 30, verdict: "不推荐",
      reasons: ["硬性条件“1-3 年跨境电商运营经验”完全空缺", "英语读写不达标，为硬性条件", "国内电商打法与亚马逊差异较大，转化成本高"],
      suggested_action: "暂不触达"
    },
    {
      name: "孙梦洁", education: "本科（英语专业）", years: 1,
      skills: ["英语专八", "亚马逊后台操作"],
      highlights: ["英语专八", "熟悉亚马逊后台各功能入口"],
      concerns: ["仅客服经验 1 年，无运营决策经验", "期望薪资 15-18K 偏高（按运营岗期望）"],
      match_score: 35, verdict: "不推荐",
      reasons: ["未独立负责链接，不满足“运营经验”要求", "客服转运营需从头培养，成本与期望薪资不匹配"],
      suggested_action: "暂不触达"
    }
  ],
  greetings: [
    {
      name: "张晓雯",
      greeting: "张晓雯你好！看到你去年把家居类目一条链接做到月销 4.2 万美金、ACOS 从 35% 优化到 22%，正是我们在找的亚马逊运营方向。我们是佛山本地的跨境电商公司，运营专员岗位（15-22K）和你背景很匹配，方便聊聊吗？",
      follow_up: ""
    },
    {
      name: "陈志豪",
      greeting: "",
      follow_up: "你提到广告投放以手动广告为主，如果给你一条 ACOS 偏高的链接，你一般从哪几个数据入手做优化？"
    },
    {
      name: "林嘉怡",
      greeting: "",
      follow_up: "实习期间你协助做过 listing 翻译和活动报名，如果转正式运营岗，你打算怎么补上独立操盘链接这段经验？"
    }
  ],
  notes: ["离线演示模式：以上为预置演示结果，非实时分析。真实使用时由 Dify 工作流实时计算。"]
};

// ---------- 读取候选人卡片 ----------
function collectBatch() {
  const cards = document.querySelectorAll('[data-role="candidate-card"]');
  const blocks = [];
  const names = [];
  cards.forEach((card) => {
    const raw = card.querySelector(".raw-profile");
    const text = raw ? raw.textContent.trim() : card.innerText.trim();
    blocks.push(text);
    names.push(card.dataset.name || "?");
  });
  return { batch: blocks.join("\n\n" + SEP + "\n\n"), names: names };
}

// ---------- 面板渲染 ----------
function ensurePanel() {
  let panel = document.getElementById("ai-screening-panel");
  if (panel) return panel;
  panel = document.createElement("div");
  panel.id = "ai-screening-panel";
  panel.innerHTML = `
    <div class="asp-header">
      <span class="asp-title">AI 筛选结果 · 只读演示</span>
      <span class="asp-mode" id="asp-mode"></span>
      <button class="asp-close" id="asp-close">×</button>
    </div>
    <div class="asp-body" id="asp-body"></div>
    <div class="asp-footer">只读模式：本插件仅读取页面文本，不点击、不发送、不操作账号</div>
  `;
  document.body.appendChild(panel);
  document.getElementById("asp-close").addEventListener("click", () => panel.remove());
  return panel;
}

function showStatus(text, sub) {
  const panel = ensurePanel();
  panel.querySelector("#asp-mode").textContent = "";
  panel.querySelector("#asp-body").innerHTML =
    '<div class="asp-loading"><div class="asp-spinner"></div><div>' + text + "</div>" +
    (sub ? '<div class="asp-sub">' + sub + "</div>" : "") + "</div>";
}

function showError(msg, offerOffline) {
  const panel = ensurePanel();
  panel.querySelector("#asp-mode").textContent = "调用失败";
  let html = '<div class="asp-error">' + escapeHtml(msg) + "</div>";
  if (offerOffline) {
    html += '<button class="asp-btn" id="asp-offline">使用离线演示结果</button>';
  }
  panel.querySelector("#asp-body").innerHTML = html;
  const btn = document.getElementById("asp-offline");
  if (btn) btn.addEventListener("click", () => renderResult(OFFLINE_RESULT, "离线演示"));
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const BADGE = {
  "推荐": ["asp-badge-rec", "推荐"],
  "待定": ["asp-badge-pend", "待定"],
  "不推荐": ["asp-badge-rej", "不推荐"]
};

function renderResult(data, modeLabel) {
  const panel = ensurePanel();
  panel.querySelector("#asp-mode").textContent = modeLabel;
  const body = panel.querySelector("#asp-body");

  const results = Array.isArray(data.sorted_results) ? data.sorted_results : [];
  const gmap = {};
  (data.greetings || []).forEach((g) => { if (g.name) gmap[g.name] = g; });
  const notes = data.notes || [];

  const s = results.reduce(
    (acc, r) => { acc[r.verdict] = (acc[r.verdict] || 0) + 1; return acc; },
    { "推荐": 0, "待定": 0, "不推荐": 0 }
  );

  let html = '<div class="asp-summary">共 ' + results.length + " 人：推荐 " + s["推荐"] +
    " · 待定 " + s["待定"] + " · 不推荐 " + s["不推荐"] + "</div>";

  results.forEach((r, i) => {
    const badge = BADGE[r.verdict] || ["asp-badge-rej", r.verdict];
    const g = gmap[r.name] || {};
    html += '<div class="asp-card">';
    html += '<div class="asp-row1"><span class="asp-rank">#' + (i + 1) + '</span><span class="asp-name">' + escapeHtml(r.name) + "</span>" +
      '<span class="asp-badge ' + badge[0] + '">' + badge[1] + '</span><span class="asp-score">' + escapeHtml(String(r.match_score)) + " 分</span></div>";
    html += '<div class="asp-meta">' + escapeHtml(r.education || "") + (r.years >= 0 ? " · " + escapeHtml(String(r.years)) + " 年经验" : "") + "</div>";
    if (Array.isArray(r.reasons) && r.reasons.length) {
      html += '<div class="asp-block"><b>判定理由</b>' + r.reasons.map((x) => "<div>· " + escapeHtml(x) + "</div>").join("") + "</div>";
    }
    if (Array.isArray(r.concerns) && r.concerns.length) {
      html += '<div class="asp-block"><b>顾虑</b>' + r.concerns.map((x) => "<div>· " + escapeHtml(x) + "</div>").join("") + "</div>";
    }
    if (g.greeting) {
      html += '<div class="asp-block"><b>打招呼话术（人工确认后发送）</b><div class="asp-text" id="asp-g-' + i + '">' + escapeHtml(g.greeting) + "</div>" +
        '<button class="asp-btn-s" data-copy="asp-g-' + i + '">复制话术</button></div>';
    }
    if (g.follow_up) {
      html += '<div class="asp-block"><b>建议追问</b><div class="asp-text" id="asp-f-' + i + '">' + escapeHtml(g.follow_up) + "</div>" +
        '<button class="asp-btn-s" data-copy="asp-f-' + i + '">复制问题</button></div>';
    }
    html += '<div class="asp-action">' + escapeHtml(r.suggested_action || "") + "</div>";
    html += "</div>";
  });

  notes.forEach((n) => { html += '<div class="asp-note">' + escapeHtml(n) + "</div>"; });

  body.innerHTML = html;
  body.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const el = document.getElementById(btn.dataset.copy);
      if (el && navigator.clipboard) navigator.clipboard.writeText(el.textContent);
      btn.textContent = "已复制";
      setTimeout(() => { btn.textContent = "复制"; }, 1200);
    });
  });
}

// ---------- 主流程 ----------
async function runFilter(forcedMode) {
  const { batch, names } = collectBatch();
  if (names.length === 0) {
    const panel = ensurePanel();
    panel.querySelector("#asp-body").innerHTML =
      '<div class="asp-error">本页未找到候选人卡片（找不到 data-role="candidate-card" 元素）。请打开模拟页面：插件演示/模拟BOSS页面.html</div>';
    return;
  }

  const cfg = await chrome.storage.local.get(["apiKey", "jdText", "mode"]);
  const mode = forcedMode || cfg.mode || "auto";

  if (mode === "offline") {
    renderResult(OFFLINE_RESULT, "离线演示");
    return;
  }

  if (!cfg.apiKey) {
    showError("尚未配置 Dify API 密钥。点击插件图标 → 设置 → 粘贴 API 密钥；或先用离线模式看效果。", true);
    return;
  }

  showStatus("正在调用工作流…", "批量阅读 " + names.length + " 位候选人并生成话术，约 1 分钟（实测约 70 秒）");
  let resp;
  try {
    resp = await chrome.runtime.sendMessage({
      type: "DIFY_RUN",
      apiKey: cfg.apiKey,
      jdText: cfg.jdText || "",
      batch: batch
    });
  } catch (e) {
    showError("插件后台未响应（" + (e && e.message ? e.message : e) + "）。请到 chrome://extensions 彻底移除本插件后重新加载，并刷新本页再试。", true);
    return;
  }

  if (resp && resp.ok && resp.resultJson) {
    try {
      renderResult(JSON.parse(resp.resultJson), "Dify 实时分析");
    } catch (e) {
      showError("工作流返回的数据无法解析：" + e.message, true);
    }
  } else {
    showError((resp && resp.error) || "工作流调用失败（无返回）", true);
  }
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "RUN_FILTER") {
    runFilter(msg.mode);
  }
});
