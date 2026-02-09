import { useState } from 'react';

function App() {
  const [status, setStatus] = useState('대기 중');
  const [extractedData, setExtractedData] = useState('');
  const [useFilter, setUseFilter] = useState(true);
  const [parentName, setParentName] = useState(''); // 1. 상품명 입력을 위한 상태 추가

  const handleExtract = async () => {
    // 상품명 입력 여부 확인
    if (!parentName.trim()) {
      alert('상품명을 먼저 입력해 주세요!');
      return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;

    setStatus('추출 중...');

    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const articles = document.querySelectorAll('article.ubea2c0');
        const data: { number: string; price: number; chinese: string; korean: string }[] = [];

        articles.forEach((article) => {
          const number = article.querySelector('.ubea2ca')?.textContent?.trim() || '';
          const priceInput = article.querySelector('input.ubea2c6') as HTMLInputElement;
          const price = parseInt(priceInput?.value?.replace(/,/g, '') || '0', 10);
          const descInput = article.querySelector('input[data-id]') as HTMLInputElement;
          const chineseName = descInput?.getAttribute('data-id') || '';
          const koreanName = descInput?.value || '';

          if (number || price) {
            data.push({ number, price, chinese: chineseName, korean: koreanName });
          }
        });
        return data;
      },
    }, (results) => {
      if (results && results[0].result) {
        let finalData = results[0].result;

        if (useFilter) {
          const over50k = finalData.filter(item => item.price >= 50000);
          if (over50k.length > 0) {
            over50k.sort((a, b) => a.price - b.price);
            const minPrice = over50k[0].price;
            const maxLimit = minPrice * 1.5;
            finalData = over50k.filter(item => item.price <= maxLimit);
          } else {
            finalData = [];
          }
        }

        // 2. CSV 변환 로직: 맨 위에 상품명 행 추가
        // 첫 번째 줄에 "상품명: 입력한이름"을 넣고, 두 번째 줄에 헤더를 넣습니다.
        const rows = [
          [`[상품명: ${parentName.replace(/"/g, '""')}]`], // 맨 위 제목 행
          ["번호", "가격", "중국어 원문", "한국어 옵션명"] // 헤더 행
        ];

        finalData.forEach(item => {
          rows.push([
            item.number, 
            item.price.toLocaleString(), 
            `"${item.chinese.replace(/"/g, '""')}"`, 
            `"${item.korean.replace(/"/g, '""')}"`
          ]);
        });

        const csvString = rows.map(row => row.join(",")).join("\n");
        setExtractedData(csvString);
        setStatus(finalData.length > 0 ? '추출 완료!' : '조건에 맞는 데이터가 없음');
      }
    });
  };

  const handleCopy = () => {
    if (!extractedData) return;
    navigator.clipboard.writeText(extractedData).then(() => {
      setStatus('클립보드 복사 완료!');
      setTimeout(() => setStatus('대기 중'), 2000);
    });
  };

  return (
    <div style={{ padding: '15px', minWidth: '450px', fontFamily: 'sans-serif', backgroundColor: '#f8f9fa' }}>
      <h4 style={{ margin: '0 0 15px 0', color: '#333' }}>📦 스마트 상품 추출기</h4>
      
      {/* 3. 상품명 입력 UI 추가 */}
      <div style={{ marginBottom: '15px' }}>
        <input 
          type="text" 
          value={parentName}
          onChange={(e) => setParentName(e.target.value)}
          placeholder="여기에 원본 상품명을 입력하세요"
          style={{
            width: '100%',
            padding: '10px',
            borderRadius: '4px',
            border: '1px solid #ddd',
            boxSizing: 'border-box',
            fontSize: '13px'
          }}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '15px', gap: '10px' }}>
        <button onClick={handleExtract} style={btnStyle('#007bff')}>데이터 추출</button>
        
        <label style={{ fontSize: '13px', display: 'flex', alignItems: 'center', cursor: 'pointer', backgroundColor: '#fff', padding: '5px 10px', borderRadius: '4px', border: '1px solid #ddd', color: '#333' }}>
          <input 
            type="checkbox" 
            checked={useFilter} 
            onChange={(e) => setUseFilter(e.target.checked)}
            style={{ marginRight: '6px' }}
          />
          최저옵션가 (5만↑ & 150%이내)
        </label>

        {extractedData && (
          <button onClick={handleCopy} style={btnStyle('#28a745')}>결과 복사</button>
        )}
      </div>

      <textarea
        readOnly
        value={extractedData}
        placeholder="데이터를 추출하면 여기에 표시됩니다."
        style={{ width: '100%', height: '220px', padding: '10px', fontSize: '12px', borderRadius: '4px', border: '1px solid #ccc', boxSizing: 'border-box', backgroundColor: '#fff', color: '#333', whiteSpace: 'pre' }}
      />

      <p style={{ marginTop: '10px', fontSize: '12px', color: status.includes('완료') ? '#28a745' : '#666' }}>
        상태: <strong>{status}</strong>
      </p>
    </div>
  );
}

const btnStyle = (color: string) => ({
  padding: '8px 16px',
  backgroundColor: color,
  color: 'white',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontWeight: 'bold' as const,
});

export default App;