블로그를 열었습니다. 마크다운 파일 하나가 글 하나가 됩니다.

## 새 글 쓰기

1. `posts` 폴더에 `my-post.md`처럼 영문 소문자와 하이픈으로 된 파일을 만듭니다.
2. `posts/index.json`에 항목을 추가합니다.
3. 로컬 서버에서 확인합니다.

```bash
python3 -m http.server 8000
```

> 글 제목은 `index.json`의 `title`이 자동으로 표시되므로, 본문 제목은 `##`부터 씁니다.

문법이 궁금하면 [마크다운 문법 안내](post.html?slug=markdown-guide)를 참고하세요.
