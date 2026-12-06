// Kiểm tra: parse sheet GIA-AO-DAI + payload ADD bảng giá (fetch stub, không gọi thật)
// Chạy: node tests/verify-gia-ao-dai.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

let failed = 0;
function check(name, cond, extra) {
  console.log((cond ? 'PASS' : 'FAIL') + '  ' + name + (cond ? '' : ' :: ' + (extra || '')));
  if (!cond) failed++;
}

// ---- Stub môi trường giống trình duyệt ----
globalThis.showToast = () => {};
globalThis.markPendingSync = () => {};
globalThis.clearPendingSync = () => {};
globalThis.getPaidAmount = () => 0;
globalThis.saveData = () => {};
globalThis.loadLocalData = () => {};
globalThis.savePrices = () => {};
globalThis.loadPrices = () => {};
globalThis.updateSyncBadge = () => {};
globalThis.GOOGLE_SHEET_ID = 'TEST';
globalThis.SHEET_AODAI = 'AO-DAI';
globalThis.SHEET_TUI = 'TUI';
globalThis.SHEET_GIA = 'GIA-AO-DAI';
globalThis.APPS_SCRIPT_URL = 'https://example.com/exec';
globalThis.orders = [];
globalThis.prices = [];

// Bắt mọi fetch để soi payload, không gửi ra ngoài
const captured = [];
globalThis.fetch = (url, opts) => {
  captured.push({ url, body: JSON.parse(opts.body) });
  return Promise.resolve({ ok: true });
};

// Nạp utils.js thật (parseToDDMMYYYY, toISODateValue — sheets.js phụ thuộc) rồi sheets.js + prices.js
(0, eval)(fs.readFileSync(path.join(root, 'js', 'utils.js'), 'utf8'));
(0, eval)(fs.readFileSync(path.join(root, 'js', 'sheets.js'), 'utf8'));
(0, eval)(fs.readFileSync(path.join(root, 'js', 'prices.js'), 'utf8'));

// ---- 1) Giả lập phản hồi gviz của sheet GIA-AO-DAI (4 dòng của người dùng) ----
const gvizJson = {
  table: {
    cols: [
      'id',
      'ten_bang_gia',
      'gioi_tinh',
      'nam',
      'tu_ngay',
      'den_ngay',
      'gia_tien',
      'hien_thi',
    ].map(l => ({ label: l })),
    rows: [
      // Dòng 1: tu_ngay là Date object (gviz trả Date cho ô định dạng ngày)
      {
        c: [
          { v: 'GAD01' },
          { v: 'Nữ (2026)' },
          { v: 'Nữ' },
          { v: 2026 },
          { v: new Date(2026, 0, 1) },
          { v: new Date(2026, 11, 31) },
          { v: 450000 },
          { v: 1 },
        ],
      },
      // Dòng 2: ngày là chuỗi d/m/yyyy
      {
        c: [
          { v: 'GAD02' },
          { v: 'Nam (2026)' },
          { v: 'Nam' },
          { v: 2026 },
          { v: '1/1/2026' },
          { v: '31/12/2026' },
          { v: 390000 },
          { v: 1 },
        ],
      },
      // Dòng 3: hien_thi = 0
      {
        c: [
          { v: 'GAD03' },
          { v: 'Nam (2025)' },
          { v: 'Nam' },
          { v: 2025 },
          { v: '1/1/2025' },
          { v: '31/12/2025' },
          { v: 360000 },
          { v: 0 },
        ],
      },
      // Dòng 4: thiếu id -> bị lọc bỏ
      {
        c: [
          { v: '' },
          { v: 'Nữ (2025)' },
          { v: 'Nữ' },
          { v: 2025 },
          { v: '1/1/2025' },
          { v: '31/12/2025' },
          { v: 420000 },
          { v: 0 },
        ],
      },
    ],
  },
};

const parsed = parseGiaAoDaiSheet(gvizJson);
check('parse ra 3 dòng hợp lệ (dòng thiếu id bị lọc)', parsed.length === 3, 'got ' + parsed.length);

const p1 = parsed[0];
check('GAD01: name', p1.name === 'Nữ (2026)', p1.name);
check('GAD01: gender', p1.gender === 'Nữ', p1.gender);
check('GAD01: year = 2026 (number)', p1.year === 2026, p1.year);
check('GAD01: startDate ISO từ Date object', p1.startDate === '2026-01-01', p1.startDate);
check('GAD01: endDate ISO', p1.endDate === '2026-12-31', p1.endDate);
check('GAD01: price = 450000', p1.price === 450000, p1.price);
check('GAD01: isActive = true (hien_thi=1)', p1.isActive === true, p1.isActive);

const p3 = parsed[2];
check('GAD03: startDate từ chuỗi 1/1/2025', p3.startDate === '2025-01-01', p3.startDate);
check('GAD03: isActive = false (hien_thi=0)', p3.isActive === false, p3.isActive);

// ---- 2) toISODateValue các biến thể ----
check('toISODateValue: ISO giữ nguyên', toISODateValue('2026-01-01') === '2026-01-01');
check('toISODateValue: 31/12/2026 -> ISO', toISODateValue('31/12/2026') === '2026-12-31');
check(
  'toISODateValue: chuỗi gviz Date(2026,0,1) -> ISO',
  toISODateValue('Date(2026,0,1)') === '2026-01-01',
  toISODateValue('Date(2026,0,1)')
);
check(
  'toISODateValue: chuỗi gviz Date(2026,11,31) -> ISO',
  toISODateValue('Date(2026,11,31)') === '2026-12-31',
  toISODateValue('Date(2026,11,31)')
);
check('toISODateValue: rỗng -> rỗng', toISODateValue('') === '');
check('toISODateValue: rác -> rỗng', toISODateValue('abc') === '');

// ---- 2b) Ô ngày gviz thật: v="Date(...)" nhưng f="1/1/2026" -> ưu tiên f ----
const gvizReal = {
  table: {
    cols: [
      'id',
      'ten_bang_gia',
      'gioi_tinh',
      'nam',
      'tu_ngay',
      'den_ngay',
      'gia_tien',
      'hien_thi',
    ].map(l => ({ label: l })),
    rows: [
      {
        c: [
          { v: 'GAD09' },
          { v: 'Test F', f: null },
          { v: 'Nữ' },
          { v: 2026, f: '2026' },
          { v: 'Date(2026,0,1)', f: '1/1/2026' },
          { v: 'Date(2026,11,31)', f: '31/12/2026' },
          { v: 450000, f: '450000' },
          { v: 1, f: '1' },
        ],
      },
    ],
  },
};
const pf = parseGiaAoDaiSheet(gvizReal)[0] || {};
check('dòng có f: tu_ngay lấy từ f', pf.startDate === '2026-01-01', pf.startDate);
check('dòng có f: den_ngay lấy từ f', pf.endDate === '2026-12-31', pf.endDate);
check('dòng có f: year vẫn đúng', pf.year === 2026, pf.year);
check('dòng có f: price vẫn đúng', pf.price === 450000, pf.price);
check('dòng có f: isActive vẫn đúng', pf.isActive === true, pf.isActive);

// ô ngày chỉ có v dạng chuỗi Date(...) (không f) -> nhánh regex
const gvizNoF = {
  table: {
    cols: [
      'id',
      'ten_bang_gia',
      'gioi_tinh',
      'nam',
      'tu_ngay',
      'den_ngay',
      'gia_tien',
      'hien_thi',
    ].map(l => ({ label: l })),
    rows: [
      {
        c: [
          { v: 'GAD10' },
          { v: 'Test NoF' },
          { v: 'Nam' },
          { v: 2026 },
          { v: 'Date(2026,0,1)' },
          { v: 'Date(2026,11,31)' },
          { v: 390000 },
          { v: 0 },
        ],
      },
    ],
  },
};
const pn = parseGiaAoDaiSheet(gvizNoF)[0] || {};
check('dòng không f: tu_ngay từ chuỗi Date(...)', pn.startDate === '2026-01-01', pn.startDate);
check('dòng không f: den_ngay từ chuỗi Date(...)', pn.endDate === '2026-12-31', pn.endDate);

// ---- 3) isoToDMY theo định dạng sheet (1/1/2026, không số 0 đứng đầu) ----
check(
  'isoToDMY: 2026-01-01 -> 1/1/2026',
  isoToDMY('2026-01-01') === '1/1/2026',
  isoToDMY('2026-01-01')
);
check(
  'isoToDMY: 2026-12-31 -> 31/12/2026',
  isoToDMY('2026-12-31') === '31/12/2026',
  isoToDMY('2026-12-31')
);
check('isoToDMY: rỗng -> rỗng', isoToDMY('') === '');

// ---- 4) syncPriceToGoogleSheets('ADD', ...) gửi đúng payload ----
const newPrice = {
  id: 'GAD-1732867200000',
  name: 'Nữ (2027)',
  gender: 'Nữ',
  year: 2027,
  startDate: '2027-01-01',
  endDate: '2027-12-31',
  price: 460000,
  isActive: true,
};
syncPriceToGoogleSheets('ADD', newPrice);
// fetch stub push payload đồng bộ nên không cần chờ microtask
check('fetch được gọi đúng 1 lần', captured.length === 1, captured.length);
const sent = captured[0] || {};
check('payload có action=ADD', sent.body && sent.body.action === 'ADD');
check(
  'payload có sheetName=GIA-AO-DAI',
  sent.body && sent.body.sheetName === 'GIA-AO-DAI',
  sent.body && sent.body.sheetName
);
const d = sent.body ? sent.body.data : {};
check('data.ten_bang_gia', d.ten_bang_gia === 'Nữ (2027)');
check('data.gioi_tinh', d.gioi_tinh === 'Nữ');
check('data.nam = 2027', d.nam === 2027);
check('data.tu_ngay dạng d/m/yyyy', d.tu_ngay === '1/1/2027', d.tu_ngay);
check('data.den_ngay dạng d/m/yyyy', d.den_ngay === '31/12/2027', d.den_ngay);
check('data.gia_tien = 460000', d.gia_tien === 460000);
check('data.hien_thi = 1', d.hien_thi === 1, d.hien_thi);

// hien_thi = 0 khi ẩn
syncPriceToGoogleSheets('ADD', { ...newPrice, isActive: false });
check('data.hien_thi = 0 khi isActive=false', captured[1].body.data.hien_thi === 0);

console.log(failed === 0 ? '\n==> TẤT CẢ PASS' : '\n==> CÓ ' + failed + ' TEST FAIL');
process.exit(failed === 0 ? 0 : 1);
