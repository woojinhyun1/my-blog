// 목록과 본문 페이지가 함께 쓰는 함수.

export async function fetchFile(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response;
}

export async function loadIndex() {
  const response = await fetchFile('posts/index.json');
  return response.json();
}

export function setDate(element, date) {
  const [year, month, day] = date.split('-').map(Number);
  element.dateTime = date;
  element.textContent = `${year}년 ${month}월 ${day}일`;
}
