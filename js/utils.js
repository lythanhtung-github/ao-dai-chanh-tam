// --- UTILS ---
function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Tổng tiền đã thu của 1 đơn (dùng chung ở orders, order-detail, dashboard, sheets)
function getPaidAmount(order) {
    return (order.lich_su_thanh_toan || []).reduce((s, p) => s + (Number(p.so_tien) || 0), 0);
}

function debounce(fn, ms) {
    let timer = null;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), ms);
    };
}

function isValidDateString(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return false;
    // Basic regex to check if format is like DD/MM/YYYY or D/M/YYYY
    const regex = /^\d{1,2}\/\d{1,2}\/\d{4}$/;
    return regex.test(dateStr.trim());
}

function getOrderYear(order) {
    if (order.ngay_tao) {
        const match = order.ngay_tao.match(/\d{4}/);
        if (match) return match[0];
    }
    return new Date(order.ts).getFullYear().toString();
}

function formatMoney(amount) {
    return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}

// Phân tích ngày từ nhiều định dạng (dd/mm/yyyy, yyyy-mm-dd, dd-mm-yyyy) -> dd/mm/yyyy
function parseToDDMMYYYY(dateStr) {
    if (!dateStr) return '';
    const str = dateStr.trim();
    // dd/mm/yyyy hoặc dd-mm-yyyy
    if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(str)) {
        const parts = str.split(/[\/\-]/);
        return `${parts[0].padStart(2,'0')}/${parts[1].padStart(2,'0')}/${parts[2]}`;
    }
    // yyyy-mm-dd
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const parts = str.split('-');
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return str;
}

// Chuyển dd/mm/yyyy -> yyyy-mm-dd (cho input type=date nếu cần)
function toInputDate(dateStr) {
    if (!dateStr) return '';
    const str = String(dateStr).trim();
    // Đã là yyyy-mm-dd thì giữ nguyên
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const ddmmyyyy = parseToDDMMYYYY(str);
    const parts = ddmmyyyy.split('/');
    if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
    return '';
}

// Định dạng hiển thị dd/mm/yyyy (giữ nguyên nếu đã đúng)
function formatDisplayDate(dateStr) {
    return parseToDDMMYYYY(dateStr);
}

// Chuẩn hóa ngày bất kỳ (Date object / chuỗi Date(y,m,d) của gviz / d/m/yyyy / ISO) về yyyy-mm-dd
// Trả '' nếu không nhận diện được định dạng (dùng cho thống kê: không đoán mò)
function toISODateValue(value) {
    if (value instanceof Date && !isNaN(value)) {
        return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
    }
    if (!value) return '';
    const s = String(value).trim();
    // gviz trả ô ngày dạng chuỗi "Date(2026,0,1)" (tháng tính từ 0)
    let m = s.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})\)$/);
    if (m) return `${m[1]}-${String(Number(m[2]) + 1).padStart(2, '0')}-${String(Number(m[3])).padStart(2, '0')}`;
    m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/); // d/m/yyyy
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    m = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/); // yyyy-m-d
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    return '';
}

// Năm/tháng của đơn tính từ ngay_tao (chuẩn dd/mm/yyyy sau khi sync).
// Trả null khi không xác định được (đơn thiếu ngày) — để thống kê xếp vào nhóm riêng
// thay vì nhét vào năm hiện tại làm sai số liệu.
function getOrderYearStrict(order) {
    const iso = toISODateValue(order.ngay_tao);
    return iso ? iso.slice(0, 4) : null;
}

function getOrderMonthStrict(order) {
    const iso = toISODateValue(order.ngay_tao);
    return iso ? String(Number(iso.slice(5, 7))) : null;
}

function getTodayFormatted() {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
}

// Chuyển đổi đơn để so sánh ngày (dd/mm/yyyy -> số yyyymmdd, fallback ts)
function getOrderDateValue(order) {
    if (isValidDateString(order.ngay_tao)) {
        const parts = order.ngay_tao.split('/');
        return Number(`${parts[2]}${parts[1].padStart(2, '0')}${parts[0].padStart(2, '0')}`);
    }
    return order.ts || 0;
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    
    let icon = '<i class="fa-solid fa-circle-check text-emerald-400 text-lg"></i>';
    if (type === 'error') {
        icon = '<i class="fa-solid fa-circle-exclamation text-rose-400 text-lg"></i>';
    } else if (type === 'warning') {
        icon = '<i class="fa-solid fa-triangle-exclamation text-amber-400 text-lg"></i>';
    } else if (type === 'info') {
        icon = '<i class="fa-solid fa-circle-info text-sky-400 text-lg"></i>';
    }
    
    toast.className = `bg-slate-900 text-white px-5 py-3 rounded-lg shadow-lg text-sm font-medium flex items-center gap-3 toast-enter pointer-events-auto`;
    toast.innerHTML = `${icon} ${message}`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.replace('toast-enter', 'toast-leave');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// Mở date picker native (input type=date ẩn) khi bấm icon lịch
function openDatePicker(btn) {
    const container = btn.closest('.relative');
    if (!container) return;
    const hiddenDateInput = container.querySelector('input[type="date"]');
    if (hiddenDateInput) {
        hiddenDateInput.classList.remove('pointer-events-none');
        hiddenDateInput.showPicker();
    }
}

