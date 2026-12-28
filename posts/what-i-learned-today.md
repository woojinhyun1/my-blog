클로드 코드와 함께 프레임워크 없이 블로그를 만들었습니다. 만들면서 HTML, CSS, JavaScript가 각각 무슨 일을 하는지 정리해 봅니다.

## HTML: 뼈대

HTML은 화면에 **무엇이 있는지**를 정합니다. 이 블로그에는 글 목록을 보여주는 `index.html`과 글 하나를 보여주는 `post.html`이 있습니다.

```html
<header class="site-header">
  <a class="site-title" href="index.html">내 블로그</a>
</header>
```

`header`, `main`, `article`처럼 의미가 있는 태그를 쓰면 코드만 봐도 어느 부분인지 알 수 있습니다.

## CSS: 모양

CSS는 그 내용이 **어떻게 보일지**를 정합니다. 글자 크기와 색, 여백, 화면 폭에 따른 배치가 모두 CSS의 일입니다.

```css
.site-title {
  color: var(--color-title);
  font-size: 1.5em;
}
```

- 색을 변수로 정해 두면 다크 모드에서는 변수 값만 바꾸면 됩니다.
- 제목을 1.5배 키우고 초록색으로 바꾸는 것도 CSS만 고쳐서 했습니다.

## JavaScript: 동작

JavaScript는 페이지가 **무엇을 할지**를 정합니다. 이 블로그에서는 다음 일을 맡습니다.

1. 마크다운 파일을 읽어 옵니다.
2. 마크다운을 HTML로 바꿔 화면에 넣습니다.
3. 버튼을 누르면 라이트 모드와 다크 모드를 전환합니다.

## 한 줄 정리

| 언어 | 역할 | 이 블로그에서 |
|------|------|---------------|
| HTML | 뼈대 | 페이지 구조 |
| CSS | 모양 | 디자인, 다크 모드 색, 모바일 화면 |
| JavaScript | 동작 | 글 불러오기, 테마 전환 |

> HTML로 짓고, CSS로 꾸미고, JavaScript로 움직입니다.
