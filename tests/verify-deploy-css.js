// Kiểm tra class Tailwind mới dùng sau đợt sửa trước deploy đều có trong css build
// Chạy: node tests/verify-deploy-css.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

// Bỏ ký tự escape trong css minify (".sm\:ml-auto" -> ".sm:ml-auto")
const css = fs.readFileSync(path.join(root, 'css', 'tailwind.css'), 'utf8').replace(/\\/g, '');
const js = fs.readFileSync(path.join(root, 'js', 'order-detail.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

let failed = 0;
function check(name, cond) {
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name);
  if (!cond) failed++;
}

// Class mới thêm trong index.html (thanh tổng kết wrap thay vì tràn ngang)
['flex-wrap', 'gap-y-1', 'sm:ml-auto'].forEach(cls => {
  check(
    'css có .' + cls,
    css.includes('.' + cls + '{') || css.includes('.' + cls + ':') || css.includes('.' + cls + ',')
  );
});

// Class thay cho w-4.5 (không tồn tại trong Tailwind) trong order-detail.js
['w-4{width', 'h-4{height', 'accent-sky-600', 'accent-emerald-600', 'accent-purple-500'].forEach(
  cls => {
    check(
      'css có .' + cls.replace('{width', ' (width)').replace('{height', ' (height)'),
      css.includes('.' + cls)
    );
  }
);

// order-detail.js không còn w-4.5/h-4.5
check('order-detail.js không còn w-4.5 h-4.5', !js.includes('w-4.5') && !js.includes('h-4.5'));

// index.html không còn onclick escaped-backtick (SyntaxError khi bấm)
check('index.html không còn onclick dạng \\`...\\${...}\\`', !/onclick="[^"]*\\`/.test(html));

// JS không còn getElementById tới element ID không tồn tại
// (check đúng dạng getElementById('id') để không dính comment giải thích trong dashboard.js)
['main-scroll', 'form-desktop-title', 'gender-male-bar'].forEach(id => {
  const used = fs.readdirSync(path.join(root, 'js')).some(f => {
    const src = fs.readFileSync(path.join(root, 'js', f), 'utf8');
    return (
      src.includes("getElementById('" + id + "')") || src.includes('getElementById("' + id + '")')
    );
  });
  check('js không còn getElementById(' + id + ')', !used);
});

// updateSyncBadge trúng ID badge thật trong index.html
check(
  'sheets.js dùng sync-badge-count-sidebar',
  fs.readFileSync(path.join(root, 'js', 'sheets.js'), 'utf8').includes('sync-badge-count-sidebar')
);
check('index.html có sync-badge-count-sidebar', html.includes('id="sync-badge-count-sidebar"'));

console.log(failed === 0 ? '\n==> TẤT CẢ PASS' : '\n==> CÓ ' + failed + ' TEST FAIL');
process.exit(failed === 0 ? 0 : 1);
