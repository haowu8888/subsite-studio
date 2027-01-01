"use client";

import React, { useEffect, useMemo, useRef } from "react";

/**
 * 自定义 HTML 子站在无同源权限的沙盒 iframe 中运行，无法直接调用平台接口。
 * 这里注入一个小脚本作为「留言桥」：
 *   - 带 data-subsite-lead 属性的 <form>（字段 name / contact / message）提交时自动转发，
 *     属性值可写一个 CSS 选择器指定提示文字显示位置，如 data-subsite-lead="#tip"；
 *   - 也可以在页面脚本里调用 window.SubSite.submitLead({ name, contact, message })。
 * 父页面校验消息来源后代为提交到 /api/public/leads，再把结果回传给 iframe。
 */
const BRIDGE_SCRIPT = `<script>(function(){
var pending={},seq=0;
window.addEventListener("message",function(e){var d=e.data;if(!d||d.type!=="subsite:lead-result")return;var p=pending[d.requestId];if(!p)return;delete pending[d.requestId];d.ok?p.resolve(d):p.reject(new Error(d.error||"提交失败"));});
window.SubSite={submitLead:function(data){data=data||{};return new Promise(function(resolve,reject){var id=++seq;pending[id]={resolve:resolve,reject:reject};parent.postMessage({type:"subsite:lead",requestId:id,visitorName:String(data.name||data.visitorName||""),visitorContact:String(data.contact||data.visitorContact||""),message:String(data.message||"")},"*");setTimeout(function(){if(pending[id]){delete pending[id];reject(new Error("提交超时，请稍后再试"));}},15000);});}};
document.addEventListener("submit",function(e){var f=e.target;if(!f||!f.hasAttribute||!f.hasAttribute("data-subsite-lead"))return;e.preventDefault();
var fd=new FormData(f),btn=f.querySelector("[type=submit]"),sel=f.getAttribute("data-subsite-lead"),tip=null;
try{tip=sel?document.querySelector(sel):null;}catch(_){}tip=tip||f.querySelector("[data-subsite-lead-status]");
if(!tip){tip=document.createElement("p");tip.setAttribute("data-subsite-lead-status","");tip.style.cssText="margin-top:8px;font-size:13px";f.appendChild(tip);}
if(btn)btn.disabled=true;tip.textContent="正在提交…";tip.style.color="";
window.SubSite.submitLead({name:fd.get("name"),contact:fd.get("contact"),message:fd.get("message")}).then(function(){f.reset();tip.textContent="提交成功，我们会尽快与你联系！";tip.style.color="#10b981";f.dispatchEvent(new CustomEvent("subsite:lead-success"));}).catch(function(err){tip.textContent=err.message;tip.style.color="#f43f5e";}).then(function(){if(btn)btn.disabled=false;});},true);
})();</script>`;

function injectBridge(html: string): string {
  const headMatch = html.match(/<head[^>]*>/i);
  if (headMatch && headMatch.index !== undefined) {
    const at = headMatch.index + headMatch[0].length;
    return html.slice(0, at) + BRIDGE_SCRIPT + html.slice(at);
  }
  const doctype = html.match(/^\s*<!doctype[^>]*>/i);
  if (doctype) {
    return doctype[0] + BRIDGE_SCRIPT + html.slice(doctype[0].length);
  }
  return BRIDGE_SCRIPT + html;
}

interface CustomHtmlFrameProps {
  siteId?: string;
  title: string;
  html: string;
  isPreview?: boolean;
  className?: string;
}

export function CustomHtmlFrame({
  siteId,
  title,
  html,
  isPreview,
  className,
}: CustomHtmlFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const srcDoc = useMemo(
    () =>
      injectBridge(
        html || "<!DOCTYPE html><html><body><h1>Empty HTML</h1></body></html>"
      ),
    [html]
  );

  useEffect(() => {
    async function onMessage(e: MessageEvent) {
      const frameWindow = frameRef.current?.contentWindow;
      if (!frameWindow || e.source !== frameWindow) return;
      const data = e.data;
      if (!data || data.type !== "subsite:lead") return;

      const reply = (ok: boolean, error?: string) =>
        frameWindow.postMessage(
          { type: "subsite:lead-result", requestId: data.requestId, ok, error },
          "*"
        );

      if (isPreview || !siteId) {
        reply(true);
        return;
      }
      try {
        const res = await fetch("/api/public/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            siteId,
            visitorName: data.visitorName,
            visitorContact: data.visitorContact,
            message: data.message,
          }),
        });
        const body = await res.json().catch(() => ({}));
        reply(res.ok, res.ok ? undefined : body.error || "提交失败");
      } catch {
        reply(false, "网络繁忙，请稍后再试");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [siteId, isPreview]);

  return (
    <iframe
      ref={frameRef}
      title={title}
      srcDoc={srcDoc}
      sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
      allow="clipboard-write"
      className={className}
    />
  );
}
