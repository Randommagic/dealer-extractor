/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useCallback } from 'react';

function App() {
  const [status, setStatus] = useState('대기 중 (옵션 수정을 클릭하세요)');
  const [extractedData, setExtractedData] = useState('');
  const [parentName, setParentName] = useState('');
  const [useFilter, setUseFilter] = useState(true);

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

  return (
    <div style={{ padding: '15px', display: 'flex', flexDirection: 'column', height: '100vh', gap: '10px' }}>
      <h3 style={{ margin: 0 }}>🚀 헤이셀러 추출기 V2</h3>
      <div style={{ fontSize: '12px', background: '#f5f5f5', padding: '10px' }}>{parentName || '상품을 감지하세요'}</div>
      <label style={{ fontSize: '12px' }}>
        <input type="checkbox" checked={useFilter} onChange={e => setUseFilter(e.target.checked)} /> 최저가 필터 (5만↑ & 1.5배)
      </label>
      <textarea readOnly value={extractedData} style={{ flex: 1, fontSize: '11px' }} />
      <button onClick={() => navigator.clipboard.writeText(extractedData)} style={{ padding: '10px', cursor: 'pointer' }}>복사하기</button>
      <div style={{ fontSize: '12px', color: '#666' }}>상태: {status}</div>
    </div>
  );
}

export default App;