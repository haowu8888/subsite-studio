"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  KeyRound,
  Loader2,
  Save,
  Trash2,
  Zap,
} from "lucide-react";

interface SavedAiConfigSummary {
  providerName: string;
  baseUrl: string;
  model: string;
  maskedKey: string;
  pointsPerGenerate?: number;
  updatedAt: string;
}

interface EnvFallbackSummary {
  providerName: string;
  baseUrl: string;
  model: string;
  maskedKey: string;
}

interface AiSettingsClientProps {
  mode?: "user" | "admin";
  initialConfig: SavedAiConfigSummary | null;
  envFallback?: EnvFallbackSummary | null;
  returnTo?: string;
  passEnabled?: boolean;
  pointCost?: number;
}

const PROVIDER_PRESETS = [
  {
    name: "DeepSeek 官方",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    hint: "性价比极高，生成中文文案与完整 HTML 网页效果优秀",
  },
  {
    name: "阿里云百炼 (通义千问)",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
    hint: "国内直连速度快、稳定性高",
  },
  {
    name: "硅基流动 SiliconFlow",
    baseUrl: "https://api.siliconflow.cn/v1",
    model: "deepseek-ai/DeepSeek-V3",
    hint: "聚合多种开源旗舰大模型",
  },
  {
    name: "Moonshot (Kimi)",
    baseUrl: "https://api.moonshot.cn/v1",
    model: "moonshot-v1-8k",
    hint: "擅长长文本结构与创意表达",
  },
  {
    name: "智谱 AI (GLM)",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    model: "glm-4-flash",
    hint: "响应极快，提供免费/低门槛额度",
  },
  {
    name: "OpenAI / 兼容中转网关",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    hint: "支持所有兼容 OpenAI /v1/chat/completions 协议的服务商",
  },
  {
    name: "本地 Ollama",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "qwen2.5:7b",
    hint: "本地私有运行（API Key 填 ollama 即可）",
  },
];

export function AiSettingsClient({
  mode = "user",
  initialConfig,
  envFallback = null,
  returnTo,
  passEnabled = false,
  pointCost = 1,
}: AiSettingsClientProps) {
  const isAdminMode = mode === "admin";
  const configEndpoint = isAdminMode ? "/api/admin/ai" : "/api/ai/config";
  const testEndpoint = isAdminMode ? "/api/admin/ai/test" : "/api/ai/test";

  const [savedConfig, setSavedConfig] = useState<SavedAiConfigSummary | null>(
    initialConfig
  );
  const [activeEnvFallback, setActiveEnvFallback] =
    useState<EnvFallbackSummary | null>(envFallback);
  const [providerName, setProviderName] = useState(
    initialConfig?.providerName ||
      (isAdminMode ? PROVIDER_PRESETS[0].name : PROVIDER_PRESETS[0].name)
  );
  const [baseUrl, setBaseUrl] = useState(
    initialConfig?.baseUrl ||
      (isAdminMode && envFallback ? envFallback.baseUrl : PROVIDER_PRESETS[0].baseUrl)
  );
  const [model, setModel] = useState(
    initialConfig?.model ||
      (isAdminMode && envFallback ? envFallback.model : PROVIDER_PRESETS[0].model)
  );
  const [apiKey, setApiKey] = useState("");
  const [pointsPerGenerate, setPointsPerGenerate] = useState(
    String(initialConfig?.pointsPerGenerate ?? pointCost)
  );

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  function applyPreset(preset: (typeof PROVIDER_PRESETS)[number]) {
    setProviderName(preset.name);
    setBaseUrl(preset.baseUrl);
    setModel(preset.model);
    if (preset.name === "本地 Ollama" && !apiKey && !savedConfig) {
      setApiKey("ollama");
    }
    setFeedback(null);
  }

  async function handleTest() {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch(testEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl,
          model,
          apiKey: apiKey.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback({
          type: "err",
          text: data.error || "连接测试未通过",
        });
      } else {
        setFeedback({
          type: "ok",
          text: `⚡ 连通成功！模型「${data.model}」正常响应（耗时 ${data.latencyMs}ms，返回：${data.reply}）`,
        });
      }
    } catch {
      setFeedback({ type: "err", text: "测试请求异常，请检查网络" });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(configEndpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerName,
          baseUrl,
          model,
          apiKey: apiKey.trim(),
          ...(isAdminMode && passEnabled
            ? { pointsPerGenerate: Number(pointsPerGenerate) }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "保存失败" });
      } else {
        setSavedConfig(data.config);
        if (typeof data.config?.pointsPerGenerate === "number") {
          setPointsPerGenerate(String(data.config.pointsPerGenerate));
        }
        setApiKey("");
        setFeedback({
          type: "ok",
          text: isAdminMode
            ? "✅ 平台默认 AI 模型配置已加密保存！所有未配置自有模型的用户现可直接使用该模型生成子站。"
            : "✅ AI 模型配置已加密保存！现在可以在新建向导和站点编辑器中直接使用 AI 建站了。",
        });
      }
    } catch {
      setFeedback({ type: "err", text: "保存异常，请重试" });
    } finally {
      setSaving(false);
    }
  }

  async function handleClear() {
    if (
      !window.confirm(
        isAdminMode
          ? "确定要清除后台保存的平台默认模型配置吗？清除后未配置环境变量的用户将无法使用平台默认模型。"
          : "确定要清除已保存的 AI 模型配置吗？清除后将无法使用平台外的自有模型。"
      )
    ) {
      return;
    }
    const res = await fetch(configEndpoint, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setSavedConfig(null);
    if (isAdminMode && "envFallback" in data) {
      setActiveEnvFallback(data.envFallback ?? null);
    }
    setApiKey("");
    setFeedback({
      type: "ok",
      text: isAdminMode
        ? "已清除后台保存的平台默认模型配置"
        : "已清除当前账号的 AI 模型配置",
    });
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex items-center justify-between gap-4 mb-6">
        <Link
          href={returnTo || "/dashboard"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{returnTo ? "返回建站页面" : "返回我的控制台"}</span>
        </Link>

        {savedConfig && returnTo && (
          <a
            href={returnTo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
          >
            <span>配置已就绪，继续 AI 建站</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8">
        {/* 头部与当前状态 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {isAdminMode ? "平台默认 AI 模型配置" : "AI 模型配置中心"}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {isAdminMode
                  ? passEnabled
                    ? "为未自配模型的用户提供平台默认 AI 建站能力，可在此直接配置模型接口与每次生成消耗的通行证点数（失败自动退回；优先于 .env 环境变量生效）"
                    : "为未自配模型的用户提供平台默认 AI 建站能力（每人每天限 10 次；优先于 .env 环境变量生效）"
                  : passEnabled
                  ? "统一管理当前账号用于「AI 一键建站」与「编辑器 AI 重塑」的大语言模型接口（配置自己的模型密钥不消耗通行证点数）"
                  : "统一管理当前账号用于「AI 一键建站」与「编辑器 AI 重塑」的大语言模型接口（必配项，一次保存全局生效）"}
              </p>
            </div>
          </div>

          {savedConfig ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                已配置：{savedConfig.model}
                {isAdminMode && passEnabled
                  ? savedConfig.pointsPerGenerate === 0
                    ? " · 免费"
                    : ` · ${savedConfig.pointsPerGenerate ?? pointCost} 点/次`
                  : ""}
              </span>
            </div>
          ) : isAdminMode && activeEnvFallback ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              <span>环境变量兜底：{activeEnvFallback.model}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold shrink-0">
              <KeyRound className="w-4 h-4" />
              <span>尚未配置模型密钥</span>
            </div>
          )}
        </div>

        {isAdminMode && !savedConfig && activeEnvFallback && (
          <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200 text-sky-900 text-xs leading-relaxed">
            当前未在后台数据库配置平台模型，系统正在使用服务器环境变量中的默认配置（
            <code className="font-mono">{activeEnvFallback.model}</code> ·{" "}
            <code className="font-mono">{activeEnvFallback.baseUrl}</code> ·{" "}
            <code className="font-mono">{activeEnvFallback.maskedKey}</code>
            ）。在此处保存后将优先使用后台配置，无需重启容器或修改环境变量。
          </div>
        )}

        {/* 一键预设选择 */}
        <div>
          <label className="block text-sm font-bold text-slate-800 mb-3">
            快速选择主流服务商预设（点击自动填入接口地址与推荐模型）
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PROVIDER_PRESETS.map((preset) => {
              const isSelected = providerName === preset.name;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`p-3.5 rounded-2xl border text-left transition ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/15"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="font-bold text-sm text-slate-900">
                    {preset.name}
                  </div>
                  <div className="text-[11px] font-mono text-indigo-600 mt-0.5 truncate">
                    {preset.model}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 line-clamp-1">
                    {preset.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 详细表单 */}
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                服务商备注名称
              </label>
              <input
                type="text"
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                placeholder="例如：DeepSeek 官方"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                模型名称 (Model ID) *
              </label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="例如：deepseek-chat / qwen-plus / gpt-4o"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 outline-none text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              API Base URL（兼容 OpenAI Chat Completions 协议）*
            </label>
            <input
              type="url"
              required
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.deepseek.com/v1"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 outline-none text-sm font-mono"
            />
            <p className="text-xs text-slate-400 mt-1">
              系统将请求 <code className="font-mono">{baseUrl.replace(/\/+$/, "")}/chat/completions</code>
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                API Key 密钥 {savedConfig ? "（留空则保留已存密钥）" : "*"}
              </label>
              {savedConfig && (
                <span className="text-xs font-mono text-emerald-600">
                  当前已存：{savedConfig.maskedKey}
                </span>
              )}
            </div>
            <input
              type="password"
              required={!savedConfig}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                savedConfig
                  ? `已保存密钥 (${savedConfig.maskedKey})，如需更换请输入新密钥`
                  : "粘贴你的 API Key，如 sk-..."
              }
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 outline-none text-sm font-mono"
            />
          </div>

          {isAdminMode && passEnabled && (
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                每次 AI 生成消耗通行证点数 *
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={10000}
                  step={1}
                  required
                  value={pointsPerGenerate}
                  onChange={(e) => setPointsPerGenerate(e.target.value)}
                  className="w-36 px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 outline-none text-sm font-mono tabular-nums"
                />
                <span className="text-sm text-slate-600 font-medium">点 / 次</span>
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                未配置自有模型的用户每次使用平台默认模型生成或重塑子站时扣除；设为{" "}
                <code className="font-mono">0</code>{" "}
                表示免费使用（沿用每天 10 次上限）。生成失败会自动退回点数；用户配置自己的 AI 模型始终不扣点数。
              </p>
            </div>
          )}

          {feedback && (
            <div
              className={`p-4 rounded-2xl border text-xs sm:text-sm font-medium leading-relaxed ${
                feedback.type === "ok"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-700"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <div>
              {savedConfig && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs sm:text-sm font-medium transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>清除已存配置</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={testing || saving}
                onClick={handleTest}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold transition disabled:opacity-50"
              >
                {testing ? (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                ) : (
                  <Zap className="w-4 h-4 text-amber-500" />
                )}
                <span>{testing ? "正在连通测试..." : "测试模型连通性"}</span>
              </button>

              <button
                type="submit"
                disabled={saving || testing}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>保存配置</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
