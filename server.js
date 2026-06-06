require("dotenv").config();

const express = require("express");
const path = require("path");
const fs = require("fs");

// #region agent log
function debugLog(location, message, data, hypothesisId) {
  const line =
    JSON.stringify({
      sessionId: "c705d0",
      location,
      message,
      data,
      hypothesisId,
      timestamp: Date.now(),
      runId: "pre-fix",
    }) + "\n";
  fs.appendFileSync(path.join(__dirname, "debug-c705d0.log"), line);
}

const envPath = path.join(__dirname, ".env");
const envExamplePath = path.join(__dirname, ".env.example");
debugLog("server.js:startup", "dotenv load check", {
  envFileExists: fs.existsSync(envPath),
  envExampleExists: fs.existsSync(envExamplePath),
  hasDeepseekKey: Boolean(process.env.DEEPSEEK_API_KEY),
  keyLength: process.env.DEEPSEEK_API_KEY ? process.env.DEEPSEEK_API_KEY.length : 0,
  cwd: process.cwd(),
}, "A");
// #endregion

const app = express();
const PORT = process.env.PORT || 3000;

const BLESSING_PROMPT =
  "为下面这个名字生成8句针对性的新年祝福语，每句祝福语之间使用'$$'分割。";

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";

app.use(express.json({ limit: "1kb" }));

function parseBlessingsContent(content) {
  return content
    .split("$$")
    .map((line) => line.trim())
    .filter(Boolean);
}

app.post("/api/blessings", async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";

  if (!name) {
    return res.status(400).json({ error: "请输入你的名字哦～" });
  }

  if (name.length > 20) {
    return res.status(400).json({ error: "名字不能超过 20 个字" });
  }

  const apiKey = process.env.DEEPSEEK_API_KEY;
  // #region agent log
  debugLog("server.js:/api/blessings", "request key check", {
    hasDeepseekKey: Boolean(apiKey),
    keyLength: apiKey ? apiKey.length : 0,
    envFileExists: fs.existsSync(envPath),
    nameLen: name.length,
  }, "A");
  // #endregion
  if (!apiKey) {
    return res.status(500).json({ error: "服务器未配置 API Key，请联系管理员" });
  }

  try {
    const response = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-v4-pro",
        messages: [
          { role: "system", content: "You are a helpful assistant." },
          { role: "user", content: `${BLESSING_PROMPT}\n${name}` },
        ],
        thinking: { type: "enabled" },
        reasoning_effort: "high",
        stream: false,
      }),
    });

    if (!response.ok) {
      return res.status(502).json({ error: `AI 服务请求失败（${response.status}）` });
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(502).json({ error: "AI 返回内容为空，请稍后重试" });
    }

    const blessings = parseBlessingsContent(content);

    if (blessings.length === 0) {
      return res.status(502).json({ error: "未能解析出祝福语，请稍后重试" });
    }

    res.json({ blessings });
  } catch {
    res.status(500).json({ error: "生成祝福语失败，请稍后重试" });
  }
});

app.use(express.static(path.join(__dirname)));

app.listen(PORT, () => {
  console.log(`服务器已启动: http://localhost:${PORT}`);
});
