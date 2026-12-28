import { loadIndex, setDate } from './posts.js';

const status = document.querySelector('#status');
const list = document.querySelector('#post-list');

function createItem({ slug, title, date, description }) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = `post.html?slug=${encodeURIComponent(slug)}`;

  const heading = document.createElement('h2');
  heading.textContent = title;
  const time = document.createElement('time');
  setDate(time, date);
  link.append(heading, time);

  if (description) {
    const summary = document.createElement('p');
    summary.textContent = description;
    link.append(summary);
  }

  item.append(link);
  return item;
}

try {
  const posts = await loadIndex();
  posts.sort((a, b) => b.date.localeCompare(a.date));
  list.append(...posts.map(createItem));
  status.textContent = posts.length ? '' : '아직 글이 없습니다.';
} catch (error) {
  console.error(error);
  status.textContent = '글 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
}
