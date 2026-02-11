/* eslint-disable @typescript-eslint/no-explicit-any */
// content.ts
console.log("✅ [Heyseller Ext] Content Script 로드됨");

window.addEventListener('HEYSELLER_DATA_CAPTURED', (event: any) => {
  console.log("🚀 [Heyseller Ext] 가로챈 데이터 포착, 앱으로 전달:", event.detail);
  chrome.runtime.sendMessage({
    type: "DATA_INTERCEPTED",
    payload: event.detail
  });
});