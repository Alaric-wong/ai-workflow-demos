// 后台服务：负责调用 Dify 工作流 API（content script 里直接 fetch 可能受 CORS 限制，统一走这里）

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === "DIFY_RUN") {
    runDify(msg).then(sendResponse);
    return true; // 异步响应
  }
});

async function runDify({ apiKey, jdText, batch }) {
  try {
    const resp = await fetch("https://api.dify.ai/v1/workflows/run", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        inputs: {
          jd_text: jdText,
          candidates_batch: batch
        },
        response_mode: "blocking",
        user: "demo-plugin"
      })
    });

    if (!resp.ok) {
      const txt = await resp.text();
      return { ok: false, error: "HTTP " + resp.status + "：" + txt.slice(0, 300) };
    }

    const data = await resp.json();
    const outputs = (data && data.data && data.data.outputs) ? data.data.outputs : {};
    return {
      ok: true,
      resultJson: outputs.result_json || "",
      report: outputs.batch_report || ""
    };
  } catch (e) {
    return { ok: false, error: "网络请求失败：" + (e && e.message ? e.message : String(e)) };
  }
}
