import Script from "next/script";

export function AnalyticsScript() {
  const umamiUrl = (process.env.NEXT_PUBLIC_ANALYTICS_SCRIPT_URL || "").trim();
  const umamiId = (process.env.NEXT_PUBLIC_ANALYTICS_WEBSITE_ID || "").trim();
  const baiduId = (process.env.NEXT_PUBLIC_BAIDU_TONGJI_ID || "").trim();

  return (
    <>
      {umamiUrl && umamiId && (
        <Script
          src={umamiUrl}
          data-website-id={umamiId}
          strategy="afterInteractive"
        />
      )}
      {baiduId && (
        <Script id="baidu-tongji" strategy="afterInteractive">
          {`var _hmt = _hmt || [];(function(){var hm=document.createElement("script");hm.src="https://hm.baidu.com/hm.js?${encodeURIComponent(
            baiduId
          )}";var s=document.getElementsByTagName("script")[0];s.parentNode.insertBefore(hm,s);})();`}
        </Script>
      )}
    </>
  );
}
