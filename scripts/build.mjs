import { readFileSync, writeFileSync } from 'node:fs';
import { collect } from './data.mjs';

const preview = process.argv.includes('--preview');
const { owned, outside, days } = preview ? JSON.parse(readFileSync('preview.local.json')) : await collect();
const original = owned.filter((r) => !r.isFork);
const forks = owned.filter((r) => r.isFork);
const fmt = (n) => n.toLocaleString('en-US');
const weekday = [0, 0, 0, 0, 0, 0, 0];
let count = 0,
  active = 0,
  streak = 0,
  longest = 0;
for (const [date, n] of days) {
  weekday[(new Date(date).getUTCDay() + 6) % 7] += n;
  count += n;
  if (n > 0) active++;
  streak = n > 0 ? streak + 1 : 0;
  longest = Math.max(streak, longest);
}
const languages = new Map();
for (const r of original) {
  if (r.nameWithOwner === 'YashKrTripathi/YashKrTripathi') continue;
  for (const { size, node } of r.languages.edges) {
    languages.set(node.name, (languages.get(node.name) || 0) + size);
  }
}
const sorted = [...languages].sort((a, b) => b[1] - a[1]);
const bytes = sorted.reduce((sum, [, n]) => sum + n, 0);
const top = sorted.slice(0, 5);
if (sorted.length > 5) top.push(['Other', sorted.slice(5).reduce((sum, [, n]) => sum + n, 0)]);
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const green = '#65f3ac',
  white = '#f1f7ff',
  muted = '#9aaec4',
  blue = '#78caff';
const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="582" viewBox="0 0 1040 582" font-family="Segoe UI,Arial,sans-serif">
<title>Yash Kumar Tripathi | GitHub activity since July 2025</title>
<defs>
<radialGradient id="a"><stop stop-color="#115b4d" stop-opacity=".5"/><stop offset="1" stop-color="#0b121c" stop-opacity="0"/></radialGradient>
<pattern id="dot" patternUnits="userSpaceOnUse" width="19" height="19"><circle cx="1" cy="1" r="1" fill="#394f65"/></pattern>
<linearGradient id="bar" x2="0" y2="1"><stop stop-color="#6affbb"/><stop offset="1" stop-color="#158c70"/></linearGradient>
</defs>
<rect x="1" y="1" width="1038" height="580" rx="24" fill="#0b121c" stroke="#27394b"/>
<ellipse cx="795" cy="146" rx="330" ry="240" fill="url(#a)"/>
<path fill="url(#dot)" opacity=".54" d="M500 16h516v282H500z"/>`,
];
function text(x, y, s, size = 16, color = white, weight = 400, anchor = 'start', mono = false) {
  svg.push(
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${color}" ${mono ? 'font-family="Consolas,monospace" letter-spacing="1"' : ''}>${esc(s)}</text>`,
  );
}
function box(x, y, w, h, fill, r = 0) {
  svg.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`);
}
function circle(x, y, r, fill) {
  svg.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`);
}
function label(x, y, s, color = green) {
  text(x, y, s, 15, color, 600, 'start', true);
}
circle(47, 46, 10, '#143d35');
circle(47, 46, 4.7, green);
label(68, 51, 'FULL-STACK DEVELOPER  /  AI');
text(36, 114, 'Yash Kumar Tripathi', 47, white, 700);
text(39, 158, 'I build AI tools and web apps, from model APIs', 21, '#c3d2e2');
text(39, 187, 'to the interfaces people use every day.', 21, '#c3d2e2');
[
  [40, fmt(count), 'Contributions'],
  [219, owned.length, 'Public repos'],
  [374, active, 'Active days'],
].forEach(([x, n, s]) => {
  text(x, 257, n, 35, white, 700);
  text(x, 283, s, 17, muted);
});
label(589, 49, 'CONTRIBUTION CALENDAR', blue);
text(995, 49, '22 weeks', 16, muted, 400, 'end');
const recent = days.slice(-154);
const peak = Math.max(1, ...recent.map((d) => d[1]));
for (let i = 0; i < 154; i++) {
  const week = Math.floor(i / 7),
    day = i % 7;
  const [date, n] = recent[i] || ['', 0];
  const t = Math.sqrt(n / peak);
  const h = n ? Math.round(9 + t * 67) : 3;
  const x = 650 + (week - day) * 15.5,
    y = 103 + (week + day) * 6.1;
  const [top, left, right] =
    n === 0
      ? ['#263a48', '#172634', '#10202b']
      : t < 0.25
        ? ['#188562', '#12513f', '#0b392f']
        : t < 0.56
          ? ['#37d68e', '#169b6c', '#0b664b']
          : ['#a5ffd1', '#44e79e', '#17966a'];
  svg.push(
    `<g transform="translate(${x} ${y})"><title>${date} · ${n}</title><path fill="${left}" d="M-14 0l14 5.5v-${h}l-14 -5.5Z"/><path fill="${right}" d="M14 0L0 5.5v-${h}l14 -5.5Z"/><path fill="${top}" d="M-14 -${h}l14 -5.5 14 5.5 -14 5.5Z"/></g>`,
  );
}
text(547, 267, 'Less', 14, muted);
['#263a48', '#188562', '#37d68e', '#a5ffd1'].forEach((c, i) => box(588 + i * 17, 256, 12, 12, c, 3));
text(661, 267, 'More', 14, muted);
box(36, 316, 968, 1, '#293949');
box(498, 345, 1, 198, '#293949');
label(40, 365, 'LANGUAGE MIX', blue);
text(460, 365, 'By code size', 15, muted, 400, 'end');
let offset = 40;
const colors = ['#f6d75b', '#55aaff', '#ac92fa', '#ff8a63', '#4ce0b1', '#8695ab'];
top.forEach(([name, n], i) => {
  const w = (420 * n) / bytes;
  box(offset, 396, Math.max(0.5, w - 1), 15, colors[i], 2);
  offset += w;
  const x = i % 2 === 0 ? 40 : 264,
    y = 454 + Math.floor(i / 2) * 36;
  circle(x + 6, y - 6, 5, colors[i]);
  text(x + 21, y, name, 17, white, 500);
  text(x + 193, y, ((n * 100) / bytes).toFixed(1) + '%', 16, muted, 400, 'end');
});
label(539, 365, 'ACTIVITY BY DAY', blue);
text(998, 365, 'Since July 2025', 15, muted, 400, 'end');
weekday.forEach((n, i) => {
  const x = 541 + i * 67,
    h = Math.round((92 * n) / Math.max(1, ...weekday));
  box(x, 420, 46, 92, '#162633', 5);
  box(x, 512 - h, 46, h, 'url(#bar)', 5);
  text(x + 23, 405, n, 16, white, 600, 'middle');
  text(x + 23, 540, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], 16, muted, 400, 'middle');
});
svg.push('</svg>');
writeFileSync(preview ? 'preview.local.svg' : 'assets/dashboard.svg', svg.join('\n') + '\n');

const lines = [
  '# Project directory',
  '',
  '[Back to my profile](https://github.com/YashKrTripathi) · [LinkedIn](https://www.linkedin.com/in/yash-kumar-tripathi-998457306/)',
  '',
  'Updated ' +
    days.at(-1)[0] +
    ' · ' +
    owned.length +
    ' public repositories · ' +
    outside.length +
    ' external repositories',
  '',
  '## GitHub activity',
  '',
  'Since joining in July 2025, GitHub records **' +
    fmt(count) +
    ' contributions** across **' +
    active +
    ' active days**. My longest run is **' +
    longest +
    ' consecutive days**. The dashboard uses the public contribution calendar. Language shares use GitHub’s code byte counts across my original repositories, excluding the profile itself.',
  '',
];
for (const [title, items] of [
  ['Original repositories', original],
  ['External contributions', outside],
  ['Forks', forks],
]) {
  lines.push('## ' + title + ' (' + items.length + ')', '');
  if (items === outside)
    lines.push(
      'Public projects GitHub lists under my contributions. These projects belong to their respective maintainers.',
      '',
    );
  if (items === forks)
    lines.push(
      'Copies of upstream repositories for exploration or collaboration. Forking alone does not indicate a contribution.',
      '',
    );
  lines.push('| Repository | Primary language |', '| --- | --- |');
  for (const item of items)
    lines.push(
      '| [' +
        (items === outside ? item.nameWithOwner : item.nameWithOwner.split('/')[1]) +
        '](' +
        item.url +
        ') | ' +
        (item.primaryLanguage?.name || '—') +
        ' |',
    );
  lines.push('');
}
if (!preview) writeFileSync('PROJECTS.md', lines.join('\n'));
console.log('Public repositories:', owned.length, 'External projects:', outside.length);
