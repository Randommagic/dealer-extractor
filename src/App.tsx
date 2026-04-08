/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useCallback } from 'react';

const PROMPT_STORAGE_KEY = 'heySellerCustomPrompt';

function App() {
  const [status, setStatus] = useState('대기 중 (옵션 수정을 클릭하세요)');
  const [extractedData, setExtractedData] = useState('');
  const [parentName, setParentName] = useState('');
  const [useFilter, setUseFilter] = useState(true);
  const [promptEditorOpen, setPromptEditorOpen] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [promptDraft, setPromptDraft] = useState('');

  const processData = useCallback((result: any) => {
    const productData = result?.data?.json;
    if (!productData) return;

    setParentName(productData.title || '이름 없음');
    const rawOptions = productData.optionList || [];

    // 가공 로직 (기존과 동일)
    let finalData = rawOptions.map((opt: any, idx: number) => ({
      number: (idx + 1).toString(),
      price: opt.price,
      chinese: opt.rawTitle || '',
      korean: opt.title || ''
    }));

    if (useFilter) {
      const over50k = finalData.filter((i: any) => i.price >= 50000);
      if (over50k.length > 0) {
        const minPrice = Math.min(...over50k.map((i: any) => i.price));
        finalData = over50k.filter((i: any) => i.price <= minPrice * 1.5);
      } else finalData = [];
    }

    const csvRows = [
      [`[상품명: ${productData.title}]`],
      ["번호", "가격", "중국어", "한국어"],
      ...finalData.map((i: any) => [i.number, i.price.toLocaleString(), i.chinese, i.korean])
    ];

    setExtractedData(csvRows.map(r => r.join(",")).join("\n"));
    setStatus('✅ 데이터 동기화 완료!');
  }, [useFilter]);

  useEffect(() => {
    const listener = (msg: any) => {
      if (msg.type === "DATA_INTERCEPTED") processData(msg.payload);
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, [processData]);

  useEffect(() => {
    chrome.storage.local.get([PROMPT_STORAGE_KEY], (r) => {
      const v = r[PROMPT_STORAGE_KEY];
      if (typeof v === 'string') setCustomPrompt(v);
    });
  }, []);

  const openPromptEditor = () => {
    setPromptDraft(customPrompt);
    setPromptEditorOpen(true);
  };

  const savePrompt = () => {
    chrome.storage.local.set({ [PROMPT_STORAGE_KEY]: promptDraft }, () => {
      setCustomPrompt(promptDraft);
      setPromptEditorOpen(false);
      setStatus('✅ 프롬프트를 저장했습니다.');
    });
  };

  const cancelPromptEdit = () => {
    setPromptEditorOpen(false);
  };

  const buildTextWithPrompt = () => {
    const p = customPrompt.trim();
    if (!p) return extractedData;
    return `${p}\n\n${extractedData}`;
  };

  const copyWithPrompt = () => {
    const text = buildTextWithPrompt();
    void navigator.clipboard.writeText(text).then(() => {
      setStatus('✅ 프롬프트와 함께 클립보드에 복사했습니다.');
    });
  };

  return (
    <div style={{ padding: '15px', display: 'flex', flexDirection: 'column', height: '100vh', gap: '10px' }}>
      <h3 style={{ margin: 0 }}>🚀 헤이셀러 추출기 0.3</h3>
      <div style={{ fontSize: '12px', background: '#f5f5f5', padding: '10px' }}>{parentName || '상품을 감지하세요'}</div>
      <label style={{ fontSize: '12px' }}>
        <input type="checkbox" checked={useFilter} onChange={e => setUseFilter(e.target.checked)} /> 최저가 필터 (5만↑ & 1.5배)
      </label>
      <button type="button" onClick={openPromptEditor} style={{ padding: '8px', cursor: 'pointer', fontSize: '12px' }}>
        프롬프트 수정
      </button>
      {promptEditorOpen && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '10px',
            border: '1px solid #ccc',
            borderRadius: '6px',
            background: '#fafafa',
            fontSize: '12px',
          }}
        >
          <div style={{ fontWeight: 600 }}>사용자 프롬프트</div>
          <textarea
            value={promptDraft}
            onChange={(e) => setPromptDraft(e.target.value)}
            placeholder="여기에 문자열 프롬프트를 입력하세요."
            style={{ minHeight: '100px', fontSize: '11px', fontFamily: 'inherit', resize: 'vertical' }}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={savePrompt} style={{ padding: '6px 12px', cursor: 'pointer' }}>
              저장
            </button>
            <button type="button" onClick={cancelPromptEdit} style={{ padding: '6px 12px', cursor: 'pointer' }}>
              취소
            </button>
          </div>
        </div>
      )}
      <textarea readOnly value={extractedData} style={{ flex: 1, fontSize: '11px' }} />
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(extractedData)}
          style={{ flex: 1, minWidth: '100px', padding: '10px', cursor: 'pointer' }}
        >
          복사하기
        </button>
        <button
          type="button"
          onClick={copyWithPrompt}
          style={{ flex: 1, minWidth: '100px', padding: '10px', cursor: 'pointer' }}
        >
          프롬프트와 함께 복사하기
        </button>
      </div>
      <div style={{ fontSize: '12px', color: '#666' }}>상태: {status}</div>
    </div>
  );
}

export default App;