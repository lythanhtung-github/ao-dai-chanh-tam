// --- ĐĂNG NHẬP & PHIÊN LÀM VIỆC ---
// Tài khoản nằm trên sheet TAI-KHOAN (cột: ID, tai_khoan, mat_khau).
// Đăng nhập đúng mới chạy startApp() (tải dữ liệu + mở Tổng quan).

// 1. Đọc danh sách tài khoản từ sheet TAI-KHOAN qua JSONP gviz
async function fetchTaiKhoan() {
    const json = await fetchSheetDataJSONP(SHEET_TAI_KHOAN);
    const cols = (json.table && json.table.cols) || [];
    const rows = (json.table && json.table.rows) || [];

    // Sheet này gviz trả label rỗng (parsedNumHeaders=0) — hàng 1 "ID/tai_khoan/mat_khau"
    // nằm trong dữ liệu. Phát hiện và dùng chính hàng đó làm tiêu đề.
    let headers = cols.map(col => (col && col.label) ? String(col.label) : '');
    const firstRowCells = (rows[0] && rows[0].c) || [];
    const firstRowValues = firstRowCells.map(cell =>
        (cell && cell.v !== undefined && cell.v !== null) ? String(cell.v).trim() : '');
    if (firstRowValues.some(v => v.toLowerCase() === 'tai_khoan')) {
        headers = firstRowValues;
        rows.shift();
    }

    // Ưu tiên map theo tên cột, thiếu thì fallback theo vị trí A/B/C
    const colIndexOf = (name, fallback) => {
        const i = headers.findIndex(h => h && h.trim().toLowerCase() === name.toLowerCase());
        return i >= 0 ? i : fallback;
    };
    const iId = colIndexOf('id', 0);
    const iUser = colIndexOf('tai_khoan', 1);
    const iPass = colIndexOf('mat_khau', 2);

    return rows.map(row => {
        const cells = (row && row.c) || [];
        const val = i => (cells[i] && cells[i].v !== undefined && cells[i].v !== null) ? String(cells[i].v).trim() : '';
        return { id: val(iId), tai_khoan: val(iUser), mat_khau: val(iPass) };
    }).filter(acc => acc.tai_khoan && acc.mat_khau);
}

// 2. Phiên đăng nhập (sessionStorage: tắt tab là đăng xuất)
function saveSession(user) {
    try {
        sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify({
            id: user.id,
            tai_khoan: user.tai_khoan,
            loginAt: Date.now()
        }));
    } catch (e) { /* bỏ qua */ }
}

function getSession() {
    try {
        const raw = sessionStorage.getItem(STORAGE_SESSION_KEY);
        if (!raw) return null;
        const session = JSON.parse(raw);
        return (session && session.tai_khoan) ? session : null;
    } catch (e) {
        return null;
    }
}

function clearSession() {
    try { sessionStorage.removeItem(STORAGE_SESSION_KEY); } catch (e) { /* bỏ qua */ }
}

// 3. Hiện tên người dùng vừa đăng nhập lên thanh trên
function applyUserToUI(user) {
    const topName = document.getElementById('user-display-name');
    if (topName) topName.innerText = user.tai_khoan;
    const dropName = document.getElementById('user-dropdown-name');
    if (dropName) dropName.innerText = user.tai_khoan;
    const dropSub = document.getElementById('user-dropdown-sub');
    if (dropSub) dropSub.innerText = user.id ? `Mã: ${user.id}` : 'Người dùng';
}

// 4. Bật/tắt màn hình đăng nhập (che toàn bộ app phía dưới).
// Dùng inline style display vì class hidden không thắng được inline display:flex
function showLoginScreen() {
    const login = document.getElementById('login-screen');
    if (!login) return;
    login.classList.remove('login-leave');
    login.style.display = 'flex';
    const input = document.getElementById('login-username');
    if (input) setTimeout(() => input.focus(), 100);
}

function hideLoginScreen() {
    const login = document.getElementById('login-screen');
    if (!login) return;
    login.classList.add('login-leave');
    setTimeout(() => {
        login.style.display = 'none';
        login.classList.remove('login-leave');
    }, 250);
}

// 5. Hiện lỗi trên form đăng nhập (và làm rung card)
function showLoginError(message) {
    const errEl = document.getElementById('login-error');
    const errText = document.getElementById('login-error-text');
    const card = document.getElementById('login-card');
    if (errEl) errEl.style.display = 'flex';
    if (errText) errText.textContent = message;
    if (card) {
        card.classList.remove('login-shake');
        // ép reflow để animation chạy lại từ đầu
        void card.offsetWidth;
        card.classList.add('login-shake');
    }
}

function clearLoginError() {
    const errEl = document.getElementById('login-error');
    if (errEl) errEl.style.display = 'none';
}

// 6. Xử lý submit form đăng nhập
async function handleLogin(event) {
    event.preventDefault();
    clearLoginError();

    const username = (document.getElementById('login-username').value || '').trim();
    const password = (document.getElementById('login-password').value || '').trim();
    if (!username || !password) {
        showLoginError('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
        return false;
    }

    const btn = document.getElementById('login-submit-btn');
    const btnText = document.getElementById('login-btn-text');
    const btnSpinner = document.getElementById('login-btn-spinner');
    const setBtnLoading = (loading, text) => {
        if (btn) btn.disabled = loading;
        if (btnText && text) btnText.innerText = text;
        if (btnSpinner) btnSpinner.style.display = loading ? 'inline-block' : 'none';
    };

    setBtnLoading(true, 'Đang kiểm tra...');

    try {
        // Tải danh sách tài khoản từ Sheet mỗi lần đăng nhập
        // (thêm/sửa tài khoản trên Sheet có hiệu lực ngay, không cần reset trình duyệt)
        const accounts = await fetchTaiKhoan();

        if (!accounts || accounts.length === 0) {
            showLoginError('Không đọc được danh sách tài khoản từ Sheet TAI-KHOAN. Kiểm tra lại quyền chia sẻ sheet.');
            setBtnLoading(false, 'Đăng nhập');
            return false;
        }

        // Tài khoản so khớp không phân biệt hoa/thường, mật khẩu so khớp chính xác
        const matched = accounts.find(acc =>
            acc.tai_khoan.toLowerCase() === username.toLowerCase() &&
            acc.mat_khau === password
        );

        if (!matched) {
            showLoginError('Tài khoản hoặc mật khẩu không đúng. Vui lòng thử lại.');
            const passInput = document.getElementById('login-password');
            if (passInput) { passInput.value = ''; passInput.focus(); }
            setBtnLoading(false, 'Đăng nhập');
            return false;
        }

        // Đăng nhập đúng: lưu phiên, hiện tên, tải dữ liệu rồi mới vào Tổng quan
        currentUser = { id: matched.id, tai_khoan: matched.tai_khoan };
        saveSession(currentUser);
        applyUserToUI(currentUser);

        setBtnLoading(true, 'Đang tải dữ liệu...');
        await startApp();

        hideLoginScreen();
        showToast(`Xin chào ${currentUser.tai_khoan}!`);
        return false;
    } catch (error) {
        console.error('Lỗi đăng nhập:', error);
        showLoginError('Không kết nối được Google Sheet. Kiểm tra mạng rồi thử lại.');
        setBtnLoading(false, 'Đăng nhập');
        return false;
    }
}

// 7. Hiện/ẩn mật khẩu trên form đăng nhập
function toggleLoginPassword() {
    const input = document.getElementById('login-password');
    const eye = document.getElementById('login-password-eye');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    if (eye) eye.className = show ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
}
