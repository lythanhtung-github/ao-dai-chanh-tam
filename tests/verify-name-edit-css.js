// Kiểm tra class Tailwind mới cho phần sửa tên có trong css build
// Chạy: node tests/verify-name-edit-css.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

const css = fs.readFileSync(path.join(root, 'css', 'tailwind.css'), 'utf8').replace(/\\/g, '');
const classes = [
  'min-w-0',
  'flex-1',
  'p-2',
  'rounded-md',
  'text-sky-600',
  'hover:text-sky-600',
  'hover:bg-sky-50',
  'active:bg-sky-100',
  'border-sky-400',
  'focus:ring-2',
  'focus:ring-sky-500',
  'text-[20px]',
  'py-1.5',
  'px-3',
];
let fail = 0;
classes.forEach(c => {
  const ok =
    css.includes('.' + c + '{') || css.includes('.' + c + ':') || css.includes('.' + c + ',');
  console.log((ok ? 'PASS' : 'FAIL') + '  css có .' + c);
  if (!ok) fail++;
});
console.log(fail === 0 ? 'ALL CSS CLASSES OK' : fail + ' MISSING');
process.exit(fail === 0 ? 0 : 1);
