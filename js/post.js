import { renderMarkdown } from './markdown.js';
import { fetchFile, loadIndex, setDate } from './posts.js';

const status = document.querySelector('#status');
const article = document.querySelector('#post');

try {
  const slug = new URLSearchParams(location.search).get('slug');
  // index.json에 등록된 slug만 읽는다.
  const meta = (await loadIndex()).find((post) => post.slug === slug);

  if (!meta) {
    status.textContent = '찾는 글이 없습니다.';
  } else {
    const response = await fetchFile(`posts/${encodeURIComponent(meta.slug)}.md`);
    document.querySelector('#post-body').innerHTML = renderMarkdown(await response.text());
    document.querySelector('#post-title').textContent = meta.title;
    setDate(document.querySelector('#post-date'), meta.date);
    document.title = `${meta.title} - 내 블로그`;
    article.hidden = false;
    status.textContent = '';
  }
} catch (error) {
  console.error(error);
  status.textContent = '글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
}
