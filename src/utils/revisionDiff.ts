export const revisionLabels = {
  title: ["Название", "Title"], description: ["Описание", "Description"],
  cover: ["Проверка обложки", "Cover check"], audit: ["Аудит кейса", "Project audit"],
  competitor: ["Сравнение проектов", "Project comparison"],
};

type Span = { changed: boolean; text: string };
const tokenize = (text: string) => text.match(/[\p{L}\p{M}\p{N}_]+|\s+|./gu) ?? [];

// Match whole words, keep punctuation, line breaks and whitespace verbatim.
// Trim common edges before allocating a bounded longest-common-subsequence table.
export function revisionDiff(before: string, after: string) {
  const a = tokenize(before), b = tokenize(after);
  const left: Span[] = [], right: Span[] = [];
  function add(row: Span[], text: string, changed = false) {
    if (!text) return;
    const tail = row.at(-1);
    if (tail?.changed === changed) tail.text += text;
    else row.push({ text, changed });
  }
  let start = 0, m = a.length, n = b.length;
  while (start < Math.min(m,n) && a[start] === b[start]) start++;
  while (m > start && n > start && a[m-1] === b[n-1]) { m--; n--; }
  const prefix = a.slice(0,start).join(""), suffix = a.slice(m).join("");
  add(left, prefix); add(right, prefix);
  const width = n-start+1;
  const cells = (m-start+1)*width;
  const coarse = cells > 1_000_000;
  if (coarse) {
    add(left, a.slice(start,m).join(""), true);
    add(right, b.slice(start,n).join(""), true);
  } else {
    const lengths = new Uint16Array(cells);
    const at = (i: number, j: number) => (i-start)*width + j-start;
    for (let i=m-1; i>=start; i--) {
      for (let j=n-1; j>=start; j--) {
        lengths[at(i,j)] = a[i] === b[j] ? 1 + lengths[at(i+1,j+1)]
          : Math.max(lengths[at(i+1,j)], lengths[at(i,j+1)]);
      }
    }
    let i = start, j = start;
    while (i<m || j<n) {
      if (i<m && j<n && a[i] === b[j]) {
        add(left,a[i++]); add(right,b[j++]);
      } else if (j===n || (i<m && lengths[at(i+1,j)] >= lengths[at(i,j+1)])) {
        add(left,a[i++],true);
      } else add(right,b[j++],true);
    }
  }
  add(left, suffix); add(right, suffix);
  return { rows: [left,right], coarse };
}
