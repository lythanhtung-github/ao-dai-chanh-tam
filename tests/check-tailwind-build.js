// Diagnostic: soi raw + stripped css cho các class variant bị nghi thiếu
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(root, 'css', 'tailwind.css'), 'utf8');
const stripped = raw.replace(/\\/g, '');
const probes = [
  'ring-sky-600',
  'ring-sky-500',
  'ring-emerald-600',
  'ring-purple-500',
  'outline-none',
  'ring-1',
  'ring-2',
  'md\\:flex-row',
  'sm\\:flex-row',
  'hover\\:bg-amber-200',
  'active\\:bg-amber-300',
  'hover\\:bg-sky-700',
  'focus\\:border-sky-500',
  'bg-amber-100',
  'bg-sky-600',
  'hover\\:bg-slate-200',
];
probes.forEach(p => {
  const plain = p.replace(/\\\\/g, '');
  console.log(
    'raw: ' +
      (raw.includes(plain) ? 'Y' : 'n') +
      ' | stripped: ' +
      (stripped.includes(plain) ? 'Y' : 'n') +
      ' | ' +
      plain
  );
});
// In ngữ cảnh quanh 'ring-sky-500' đầu tiên nếu có
const i = stripped.indexOf('ring-sky-500');
console.log(
  'context ring-sky-500:',
  i > -1 ? stripped.slice(Math.max(0, i - 40), i + 60) : '(không có)'
);
