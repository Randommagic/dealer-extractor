export const extractDealerData = () => {
    const articles = document.querySelectorAll('article.ubea2c0');
    const rows: string[][] = [["번호", "가격", "중국어 원문", "한국어 옵션명"]];
  
    articles.forEach((article) => {
      const number = article.querySelector('.ubea2ca')?.textContent?.trim() || '';
      const priceInput = article.querySelector('input.ubea2c6') as HTMLInputElement;
      const price = priceInput?.value?.replace(/,/g, '') || '';
      const descInput = article.querySelector('input[data-id]') as HTMLInputElement;
      const chineseName = descInput?.getAttribute('data-id') || '';
      const koreanName = descInput?.value || '';
  
      if (number || price || chineseName || koreanName) {
        rows.push([number, price, `"${chineseName}"`, `"${koreanName}"`]);
      }
    });
  
    return rows.map(row => row.join(",")).join("\n");
  };