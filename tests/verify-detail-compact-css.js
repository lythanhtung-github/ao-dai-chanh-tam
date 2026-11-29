// Kiểm tra: MỌI class mà order-detail.js dùng phải tồn tại trong css đã build
// (tailwind.css hoặc styles.css) — quét động nên không sợ quên cập nhật danh sách.
// Lưu ý: css minify có escape ".text-\[12\.5px\]" -> bỏ "\\" trước khi soi.
// Chạy: node tests/verify-detail-compact-css.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

const tailwind = fs.readFileSync(path.join(root, 'css', 'tailwind.css'), 'utf8').replace(/\\/g, '');
const styles = fs.readFileSync(path.join(root, 'css', 'styles.css'), 'utf8');
const fontawesome = fs.readFileSync(path.join(root, 'assets', 'css', 'fontawesome-all.min.css'), 'utf8').replace(/\\/g, '');
const js = fs.readFileSync(path.join(root, 'js', 'order-detail.js'), 'utf8');

// Trích mọi token trong class="..." của order-detail.js.
// Token phải khớp charset tên class (bắt đầu bằng chữ) để loại các mảnh
// ternary JS như ? 'fa-check' : phát sinh từ ${...} trong template literal.
const classTokens = new Set();
const re = /class="([^"]*)"/g;
const classNameRe = /^[A-Za-z][A-Za-z0-9_\-\[\].%:/]*$/;
let m;
while ((m = re.exec(js)) !== null) {
    m[1].split(/\s+/).forEach(c => { if (c && classNameRe.test(c)) classTokens.add(c); });
}

let failed = 0;
function check(name, cond) {
    console.log((cond ? 'PASS' : 'FAIL') + '  ' + name);
    if (!cond) failed++;
}

// Class có variant (hover:, focus:, peer-checked:...) trong CSS xuất hiện dạng
// ".focus\:ring-sky-500:focus{" -> sau khi bỏ "\\" là ".focus:ring-sky-500:focus{"
// nên soi nguyên token kèm các ký tự đi sau hợp lệ ({ : , > space ~).
function inCss(cls) {
    const bare = '.' + cls;
    const followed = [bare + '{', bare + ':', bare + ',', bare + '>', bare + ' ', bare + '~'];
    const sources = cls.startsWith('fa-') ? [fontawesome] : [tailwind, styles];
    return sources.some(src => followed.some(f => src.includes(f)));
}

classTokens.forEach(cls => {
    check('.' + cls, inCss(cls));
});

// order-detail.js không còn khối màu cũ + có chip màu
['colorsEditHtml', 'Màu sắc áo dài'].forEach(s => {
    check('đã bỏ "' + s + '"', !js.includes(s));
});
check('có colorPillsHtml (chip màu)', js.includes('colorPillsHtml'));

console.log(failed === 0 ? '\nALL OK' : '\n' + failed + ' MISSING');
process.exit(failed === 0 ? 0 : 1);
