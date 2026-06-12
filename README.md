# 📖 Smart Reader

`.txt` · `.md` 파일을 위한 브라우저 기반 읽기 전용 뷰어입니다. 파일을 업로드해 깔끔한 화면에서 읽고, 중요한 문구를 하이라이트하거나 복사할 수 있습니다. 읽던 위치와 하이라이트는 자동으로 저장되어 다음에 다시 열었을 때 그대로 이어집니다.

## ✨ 주요 기능

- **파일 업로드** — `.txt`, `.md` 파일을 업로드해 사이드바에서 관리합니다. 여러 파일을 동시에 올릴 수 있습니다.
- **마크다운 렌더링** — `.md` 파일은 [react-markdown](https://github.com/remarkjs/react-markdown)으로 서식이 적용된 형태로 표시되고, `.txt` 파일은 원문 그대로 표시됩니다.
- **하이라이트** — 텍스트를 드래그하면 나타나는 툴팁에서 원하는 구간을 하이라이트할 수 있습니다.
- **문구 복사(공유)** — 선택한 문구를 클립보드로 바로 복사합니다.
- **이어읽기** — 스크롤 위치를 비율(%)로 저장해 다시 열었을 때 같은 지점으로 자동 이동합니다.
- **로컬 저장** — 업로드한 파일, 하이라이트, 읽던 위치는 모두 브라우저 `localStorage`에 저장됩니다. 별도의 서버나 로그인이 필요 없습니다.

## 🛠 기술 스택

| 항목 | 내용 |
|------|------|
| 프레임워크 | [React 19](https://react.dev/) (Create React App / `react-scripts`) |
| 스타일링 | [Tailwind CSS 3](https://tailwindcss.com/) (PostCSS · Autoprefixer) |
| 마크다운 | [react-markdown](https://github.com/remarkjs/react-markdown) |
| 아이콘 | [lucide-react](https://lucide.dev/) |
| 저장소 | 브라우저 `localStorage` |

## 🚀 시작하기

### 사전 요구사항

- [Node.js](https://nodejs.org/) (LTS 권장)
- npm

### 설치 및 실행

```bash
# 저장소 클론
git clone https://github.com/eunnwk/smart-reader.git
cd smart-reader

# 의존성 설치
npm install

# 개발 서버 실행 (http://localhost:3000)
npm start
```

### 프로덕션 빌드

```bash
npm run build
```

빌드 결과물은 `build/` 디렉터리에 생성되며, 정적 호스팅 서비스에 그대로 배포할 수 있습니다.

## 📂 프로젝트 구조

```
smart-reader/
├── public/
│   └── index.html        # HTML 진입점
├── src/
│   ├── App.js            # 메인 컴포넌트 (업로드 · 하이라이트 · 이어읽기 로직)
│   ├── index.js          # React 렌더 진입점
│   └── index.css         # Tailwind 지시자 및 전역 스타일
├── tailwind.config.js    # Tailwind 설정
├── postcss.config.js     # PostCSS 설정
└── package.json
```

## 📝 사용 방법

1. 좌측 사이드바의 **파일 업로드** 버튼을 눌러 `.txt` 또는 `.md` 파일을 선택합니다.
2. 사이드바 목록에서 읽을 파일을 클릭합니다.
3. 본문에서 텍스트를 드래그하면 **하이라이트**·**공유** 툴팁이 나타납니다.
   - **하이라이트**: 선택 구간을 강조 표시합니다.
   - **공유**: 선택한 문구를 클립보드로 복사합니다.
4. 스크롤한 위치는 자동으로 저장되어 다음 방문 시 이어서 읽을 수 있습니다.

> 모든 데이터는 사용자의 브라우저에만 저장됩니다. 브라우저 데이터를 삭제하면 업로드한 파일과 하이라이트도 함께 사라집니다.

## 📄 라이선스

별도의 라이선스가 지정되지 않은 개인 프로젝트입니다.
