// Kiểm tra spec footer modal chi tiết đơn (bản inline style hiện tại)
// Footer: thanh nền #F8FAFC, nút phụ (Hủy/Phục hồi) transparent, nút LƯU teal cao 40px
// Chạy: node tests/verify-footer-buttons-spec.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

const js = fs.readFileSync(path.join(root, 'js', 'order-detail.js'), 'utf8');
let failed = 0;
function check(name, cond, extra) {
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name + (cond ? '' : ' :: ' + (extra || '')));
  if (!cond) failed++;
}

// Thanh footer: nền sáng, dàn ngang space-between, đệm 16px 24px
check(
  'footer bar inline style (flex space-between, padding 16px 24px)',
  js.includes('justify-content: space-between; padding: 16px 24px; background: #F8FAFC')
);

// Nút phụ Hủy/Phục hồi: transparent, hover đổi màu, chạm thoải mái (padding 8px 12px)
check(
  'nút phụ transparent + hover',
  js.includes('background: transparent; border: none; color: #E11D48') &&
    js.includes('background: transparent; border: none; color: #059669')
);
check('nút phụ padding 8px 12px', js.includes('padding: 8px 12px; border-radius: 8px;'));

// Nút LƯU: teal, cao 40px, min-width 130px — đủ to để chạm trên mobile
check(
  'nút LƯU teal cao 40px min-width 130px',
  js.includes('height: 40px; padding: 0 24px; min-width: 130px;')
);

// Không quay lại class Tailwind cũ của footer (đã thay bằng inline style)
['mt-5 pt-4', 'min-h-[46px]', 'items-stretch'].forEach(cls => {
  check('order-detail.js không còn "' + cls + '"', !js.includes(cls));
});

console.log(failed === 0 ? '\n==> TẤT CẢ PASS' : '\n==> CÓ ' + failed + ' TEST FAIL');
process.exit(failed === 0 ? 0 : 1);
