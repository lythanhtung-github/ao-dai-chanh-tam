// Kiểm tra: class Tailwind mới có trong css build + logic toggleDetailColor
// Chạy: node tests/verify-order-detail-colors.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

let failed = 0;
function check(name, cond) {
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name);
  if (!cond) failed++;
}

// ---- 1) Class Tailwind dùng trong order-detail.js phải có trong css đã build ----
// Bỏ ký tự escape trong css minify (vd ".gap-1\.5" -> ".gap-1.5") rồi soi chuỗi thường
const css = fs.readFileSync(path.join(root, 'css', 'tailwind.css'), 'utf8').replace(/\\/g, '');
const js = fs.readFileSync(path.join(root, 'js', 'order-detail.js'), 'utf8');
[
  'gap-1.5',
  'w-7',
  'h-7',
  'shadow-inner',
  'rounded-xl',
  'text-[12.5px]',
  'text-teal-600',
  'text-slate-400',
  'text-slate-300',
  'text-teal-500',
  'grid-cols-3',
  'cursor-pointer',
  'transition-all',
].forEach(cls => {
  check(
    'css có .' + cls,
    css.includes('.' + cls + '{') || css.includes('.' + cls + ':') || css.includes('.' + cls + ',')
  );
});

// ---- 2) Nút "Sửa" đã bị xóa khỏi màn hình chi tiết ----
check('order-detail.js không còn nút Sửa (editOrderInfo)', !js.includes('editOrderInfo'));
// Khối "Màu sắc áo dài" cũ đã thay bằng chip màu gọn (colorPillsHtml)
check('order-detail.js có chip màu (colorPillsHtml)', js.includes('colorPillsHtml'));
check('order-detail.js có toggleDetailColor', js.includes('function toggleDetailColor'));

// ---- 3) Mô phỏng logic toggleDetailColor ----
const sandbox = `
let orders = [];
let toasts = [];
let confirmResult = true;
let confirmCalls = 0;
const COLOR_MAP = { 'CAM': 'bg-orange-500', 'LAM': 'bg-blue-500', 'VÀNG': 'bg-yellow-400' };
function showToast(msg, type) { toasts.push({ msg, type }); }
function confirm() { confirmCalls++; return confirmResult; }
function saveData() {}
function markPendingSync() {}
function formatMoney(n) { return n.toLocaleString('vi-VN') + 'đ'; }
function renderOrderDetail() {}
function renderOrders() {}
function createEmptyColorDetail() { return { nhan_tho: false, ngay_nhan_tho: null, giao_khach: false, ngay_giao: null, gui_tien_tho: false, ngay_gui_tien: null }; }
function colorHasProgress(det) {
    if (!det) return false;
    return det.nhan_tho || det.giao_khach || det.gui_tien_tho ||
        det.ngay_nhan_tho || det.ngay_giao || det.ngay_gui_tien;
}
function evaluateOrderStatus(order) {
    if (order.status === 'HỦY') return;
    const paid = 0; // giả lập chưa thu tiền
    const isFullyPaid = paid >= order.price;
    if (order.type === 'aodai') {
        const totalColors = order.colors.length;
        const delivered = order.colors.filter(c => order.chi_tiet_mau[c] && order.chi_tiet_mau[c].giao_khach).length;
        const receivedFromTailor = order.colors.filter(c => order.chi_tiet_mau[c] && order.chi_tiet_mau[c].nhan_tho).length;
        const sentMoneyToTailor = order.colors.filter(c => order.chi_tiet_mau[c] && order.chi_tiet_mau[c].gui_tien_tho).length;
        const allColorsComplete = delivered === totalColors && receivedFromTailor === totalColors
            && sentMoneyToTailor === totalColors && isFullyPaid;
        if (allColorsComplete) order.status = 'HOÀN TẤT';
        else if (paid > 0 || receivedFromTailor > 0 || delivered > 0 || sentMoneyToTailor > 0) order.status = 'ĐANG XỬ LÝ';
        else order.status = 'MỚI';
    }
}
`;

// Trích hàm toggleDetailColor từ file thật để test đúng code đang chạy
const m = js.match(
  /\/\/ Thêm\/bớt màu áo[\s\S]*?function toggleDetailColor\(orderId, color\) \{[\s\S]*?\n\}/
);
check('trích được toggleDetailColor từ file', !!m);

const full =
  sandbox +
  '\n' +
  (m ? m[0] : '') +
  `
// ---- Test ----
const order = {
    id: 'ORD-1', type: 'aodai', status: 'MỚI', price: 900000,
    colors: ['CAM', 'LAM'],
    chi_tiet_mau: {
        'CAM': { nhan_tho: true, ngay_nhan_tho: '20/11/2026', giao_khach: false, ngay_giao: null, gui_tien_tho: false, ngay_gui_tien: null },
        'LAM': { nhan_tho: false, ngay_nhan_tho: null, giao_khach: false, ngay_giao: null, gui_tien_tho: false, ngay_gui_tien: null }
    }
};
orders = [order];

// 3a) Thêm màu VÀNG: giá = 900000/2 * 3 = 1.350.000
toggleDetailColor('ORD-1', 'VÀNG');
console.log('after add:', JSON.stringify(order.colors), order.price);
check('thêm màu -> 3 màu', order.colors.length === 3 && order.colors.includes('VÀNG'));
check('thêm màu -> giá = 1.350.000', order.price === 1350000);
check('thêm màu -> chi_tiet_mau[VÀNG] rỗng', order.chi_tiet_mau['VÀNG'] && order.chi_tiet_mau['VÀNG'].nhan_tho === false);

// 3b) Bớt màu LAM (không tiến độ): giá = 450000 * 2
confirmCalls = 0;
toggleDetailColor('ORD-1', 'LAM');
console.log('after remove:', JSON.stringify(order.colors), order.price);
check('bớt màu LAM -> không hỏi xác nhận (không có tiến độ)', confirmCalls === 0);
check('bớt màu -> còn 2 màu, không có LAM', order.colors.length === 2 && !order.colors.includes('LAM'));
check('bớt màu -> giá = 900.000', order.price === 900000);
check('bớt màu -> xóa chi_tiet_mau[LAM]', !('LAM' in order.chi_tiet_mau));

// 3c) Bớt màu CAM (có tiến độ) nhưng từ chối confirm -> không đổi
confirmResult = false;
const priceBefore = order.price;
const colorsBefore = JSON.stringify(order.colors);
toggleDetailColor('ORD-1', 'CAM');
check('từ chối confirm -> màu giữ nguyên', JSON.stringify(order.colors) === colorsBefore && order.price === priceBefore);

// 3d) Bớt màu CAM, đồng ý confirm -> xóa
confirmResult = true;
toggleDetailColor('ORD-1', 'CAM');
check('đồng ý confirm -> còn 1 màu VÀNG', order.colors.length === 1 && order.colors[0] === 'VÀNG');
check('giá = 450.000', order.price === 450000);

// 3e) Bớt màu cuối cùng -> chặn
toggleDetailColor('ORD-1', 'VÀNG');
check('chặn bớt màu cuối cùng', order.colors.length === 1 && order.colors[0] === 'VÀNG');
check('toast lỗi khi chặn', toasts.some(t => t.type === 'error' && t.msg.includes('ít nhất 1 màu')));
`;

try {
  eval(full);
} catch (err) {
  console.log('FAIL  chạy test bị lỗi: ' + err.message);
  failed++;
}

console.log(failed === 0 ? '\n==> TẤT CẢ PASS' : '\n==> CÓ ' + failed + ' TEST FAIL');
process.exit(failed === 0 ? 0 : 1);
