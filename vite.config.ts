import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        // 1. 사이드바/팝업 페이지
        main: resolve(__dirname, 'index.html'),
        // 2. 백그라운드 서비스 워커
        background: resolve(__dirname, 'src/background.ts'),
        // 3. 컨텐츠 스크립트 추가 (✨ 중요!)
        content: resolve(__dirname, 'src/content.ts'), 
      },
      output: {
        // 빌드된 파일 이름을 고정 (manifest.json에서 참조하기 쉽게 해시값 제거)
        entryFileNames: '[name].js', 
      },
    },
    outDir: 'dist',
    // 라이브러리 모드가 아니므로 소스맵은 선택사항입니다.
    sourcemap: false,
  },
});