/* eslint-disable @typescript-eslint/no-explicit-any */
// background.ts
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// 탭이 업데이트될 때마다 가로채기 스크립트 주입
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.includes("heyseller.kr")) {
    chrome.scripting.executeScript({
      target: { tabId },
      func: injectFetchInterceptor,
      world: 'MAIN' // ✨ 핵심: 페이지의 '진짜' JS 환경에 침투
    });
  }
});
function injectFetchInterceptor() {
  if ((window as any)._isInterceptorInjected) return;
  (window as any)._isInterceptorInjected = true;
  
  console.log("💉 [Heyseller Ext] Fetch & XHR Interceptor 주입됨!");

  // --- 1. Fetch 가로채기 ---
  const { fetch: originalFetch } = window;
  window.fetch = async (...args) => {
    const response = await originalFetch(...args);
    const url = typeof args[0] === 'string' ? args[0] : (args[0] as Request).url;

    if (url.includes("/api/v1/product/")) {
      console.log("🎯 [Fetch] 목표 API 발견:", url);
      const clone = response.clone();
      clone.json().then(data => {
        window.dispatchEvent(new CustomEvent('HEYSELLER_DATA_CAPTURED', { detail: data }));
      }).catch(err => console.error("❌ Fetch JSON 파싱 에러:", err));
    }
    return response;
  };

  // --- 2. XMLHttpRequest(XHR) 가로채기 ---
  const XHR = XMLHttpRequest.prototype;
  const originalOpen = XHR.open;
  const originalSend = XHR.send;

  // arguments 대신 ...args (Rest parameters) 사용
  XHR.open = function(this: XMLHttpRequest, ...args: any[]) {
    const url = args[1]; // open(method, url, ...) 에서 두 번째 인자가 URL
    (this as any)._url = typeof url === 'string' ? url : url.toString();
    return originalOpen.apply(this, args as any);
  };

  XHR.send = function(this: XMLHttpRequest, ...args: any[]) {
    this.addEventListener('load', function() {
      const url = (this as any)._url;
      if (url && url.includes("/api/v1/product/")) {
        console.log("🎯 [XHR] 목표 API 발견:", url);
        try {
          const data = JSON.parse(this.responseText);
          window.dispatchEvent(new CustomEvent('HEYSELLER_DATA_CAPTURED', { detail: data }));
        } catch (err) {
          console.error("❌ XHR JSON 파싱 에러:", err);
        }
      }
    });
    return originalSend.apply(this, args as any);
  };
}