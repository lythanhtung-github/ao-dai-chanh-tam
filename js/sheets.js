// --- GOOGLE SHEETS SYNC (WRITE) ---
function syncToGoogleSheets(action, order) {
    try {
        const sheetName = order.type === 'aodai' ? SHEET_AODAI : SHEET_TUI;
        
        let don_gia = "";
        if (order.type === 'aodai' && order.colors && order.colors.length > 0) {
            don_gia = order.price / order.colors.length;
        } else if (order.type === 'tui') {
            don_gia = BAG_PRICE;
        }

        // Chuẩn hóa chi_tiet_mau trước khi sync: gửi ngay_giao (ngày) + giao_khach (boolean = có ngày không)
        const normalizedProgress = {};
        if (order.type === 'aodai' && order.chi_tiet_mau && typeof order.chi_tiet_mau === 'object') {
            Object.entries(order.chi_tiet_mau).forEach(([color, det]) => {
                if (!det || typeof det !== 'object') return;
                normalizedProgress[color] = {
                    nhan_tho: !!det.nhan_tho,
                    ngay_nhan_tho: det.ngay_nhan_tho || null,
                    giao_khach: !!det.ngay_giao,  // Boolean: true nếu có ngày giao (trước ngay_giao)
                    ngay_giao: det.ngay_giao || null,
                    gui_tien_tho: !!det.gui_tien_tho,
                    ngay_gui_tien: det.ngay_gui_tien || null
                };
            });
        }

        const payload = {
            action: action, 
            sheetName: sheetName,
            data: {
                id: order.id,
                ngay_tao: order.ngay_tao || new Date(order.ts).toLocaleDateString('vi-VN'),
                ho_ten: order.name,
                gioi_tinh: order.gender || "",
                nhom_sinh_hoat: order.group,
                so_dien_thoai: "", 
                mau_sac: order.colors ? order.colors.join(', ') : "",
                don_gia: don_gia,
                tong_tien: order.price,
                da_thu: getPaidAmount(order),
                trang_thai_tong: order.status,
                lich_su_thu_tien: order.lich_su_thanh_toan || [],
                tien_do_san_pham: order.type === 'aodai' ? (Object.keys(normalizedProgress).length > 0 ? normalizedProgress : null) : null,
                tien_do_giao_tui: order.type === 'tui' ? { da_giao: order.delivered_quantity || 0 } : null,
                ghi_chu: "" 
            }
        };

        // Gửi thẳng payload chuỗi JSON (Không dùng headers để tránh Preflight CORS bị chặn)
        // no-cors không đọc được phản hồi -> đánh dấu "chưa đồng bộ" cho tới khi request gửi thành công
        markPendingSync(order.id);
        fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify(payload)
        }).then(() => {
            console.log('Đã gửi yêu cầu đồng bộ lên Cloud:', action, order.id);
            clearPendingSync(order.id);
        }).catch(e => {
            console.error('Lỗi khi fetch đồng bộ:', e);
            updateSyncBadge();
        });

    } catch (error) {
        console.error('Lỗi hàm syncToGoogleSheets:', error);
    }
}

// --- ĐỒNG BỘ BẢNG GIÁ LÊN GOOGLE SHEET (GIA-AO-DAI) ---
// Cột trên sheet: id, ten_bang_gia, gioi_tinh, nam, tu_ngay, den_ngay, gia_tien, hien_thi
// Gửi cùng contract với syncToGoogleSheets: { action, sheetName, data }
function syncPriceToGoogleSheets(action, price) {
    try {
        const payload = {
            action: action,
            sheetName: SHEET_GIA,
            data: {
                id: price.id,
                ten_bang_gia: price.name,
                gioi_tinh: price.gender || "",
                nam: price.year || "",
                tu_ngay: isoToDMY(price.startDate),
                den_ngay: isoToDMY(price.endDate),
                gia_tien: price.price,
                hien_thi: price.isActive ? 1 : 0
            }
        };

        // no-cors như sync đơn hàng: không đọc được phản hồi, coi thành công khi request gửi đi
        fetch(APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify(payload)
        }).then(() => {
            console.log('Đã gửi yêu cầu đồng bộ bảng giá lên Cloud:', action, price.id);
        }).catch(e => {
            console.error('Lỗi khi đồng bộ bảng giá:', e);
            showToast('Lỗi khi gửi bảng giá lên Cloud!', 'error');
        });
    } catch (error) {
        console.error('Lỗi hàm syncPriceToGoogleSheets:', error);
    }
}

// --- BADGE & THỬ LẠI ĐỒNG BỘ ---
function updateSyncBadge() {
    const count = pendingSyncIds.length;
    // Badge nằm ở card "Đồng bộ dữ liệu" trên sidebar (index.html: sync-badge-count-sidebar).
    // Trước đây hàm tìm sync-badge/sync-badge-mobile không tồn tại nên badge không bao giờ hiện.
    const countEl = document.getElementById('sync-badge-count-sidebar');
    if (!countEl) return;
    countEl.classList.toggle('hidden', count === 0);
    countEl.innerText = count;
}

function retryPendingSync() {
    if (pendingSyncIds.length === 0) {
        showToast('Mọi đơn hàng đã được đồng bộ.', 'info');
        return;
    }
    const targets = orders.filter(o => pendingSyncIds.includes(o.id));
    showToast(`Đang thử đồng bộ lại ${targets.length} đơn...`, 'info');
    targets.forEach(o => syncToGoogleSheets('UPDATE', o));
}

// --- GOOGLE SHEETS DATA FETCH ---

// 1. Hàm tải dữ liệu bỏ qua CORS (JSONP Callback) — có timeout 12s để init không treo vĩnh viễn
function fetchSheetDataJSONP(sheetName) {
    return new Promise((resolve, reject) => {
        const callbackName = 'gvizCallback_' + Math.random().toString(36).substr(2, 9);
        const script = document.createElement('script');
        script.src = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:json;responseHandler:${callbackName}&sheet=${sheetName}`;

        const cleanup = () => {
            delete window[callbackName];
            script.remove();
            clearTimeout(timeoutId);
        };
        const timeoutId = setTimeout(() => {
            cleanup();
            reject(new Error(`Quá 12s không nhận được dữ liệu sheet: ${sheetName}`));
        }, 12000);

        window[callbackName] = function(data) {
            cleanup();
            resolve(data);
        };

        script.onerror = function() {
            cleanup();
            reject(new Error(`Không thể tải script cho sheet: ${sheetName}`));
        };

        document.body.appendChild(script);
    });
}

// 2. Chuyển đổi dữ liệu Google Sheet sang chuẩn của Web
function parseGoogleSheetObject(json, type) {
    try {
        const headers = json.table.cols.map(col => col ? col.label : '');
        
        return json.table.rows.map(row => {
            const obj = {};
            row.c.forEach((cell, i) => {
                const header = headers[i];
                if (header) {
                    // Ô ngày (ngay_tao): gviz trả v là chuỗi "Date(2026,10,29)",
                    // giá trị hiển thị đúng ("29/11/2026") nằm ở f — ưu tiên f
                    let value;
                    if (!cell) {
                        value = '';
                    } else if (header === 'ngay_tao') {
                        value = (cell.f !== undefined && cell.f !== null && cell.f !== '') ? cell.f : cell.v;
                    } else {
                        value = cell.v;
                    }
                    // Giải mã cột JSON
                    if (header === 'lich_su_thu_tien' || header === 'tien_do_san_pham' || header === 'tien_do_giao_tui') {
                        try {
                            value = value ? JSON.parse(value) : (header === 'lich_su_thu_tien' ? [] : {});
                        } catch(e) {
                            value = header === 'lich_su_thu_tien' ? [] : {};
                        }
                    }
                    obj[header] = value;
                }
            });

            // Chuẩn hóa ngày tạo về dd/mm/yyyy
            // (hỗ trợ: Date object, chuỗi "Date(y,m,d)" của gviz, dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd)
            let ngayTaoChuan = '';
            if (obj.ngay_tao instanceof Date && !isNaN(obj.ngay_tao)) {
                ngayTaoChuan = `${String(obj.ngay_tao.getDate()).padStart(2, '0')}/${String(obj.ngay_tao.getMonth() + 1).padStart(2, '0')}/${obj.ngay_tao.getFullYear()}`;
            } else if (obj.ngay_tao) {
                const s = String(obj.ngay_tao).trim();
                // Phương án dự phòng khi f rỗng: tách trực tiếp chuỗi "Date(2026,10,29)" (tháng tính từ 0)
                const gviz = s.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})\)$/);
                if (gviz) {
                    ngayTaoChuan = `${gviz[3].padStart(2, '0')}/${String(Number(gviz[2]) + 1).padStart(2, '0')}/${gviz[1]}`;
                } else {
                    ngayTaoChuan = parseToDDMMYYYY(s) || '';
                }
            }

            // Xử lý fallback an toàn cho mảng lịch sử thanh toán
            let parsedHistory = [];
            if (Array.isArray(obj.lich_su_thu_tien) && obj.lich_su_thu_tien.length > 0) {
                parsedHistory = obj.lich_su_thu_tien.map(p => ({
                    ngay: parseToDDMMYYYY(p.ngay || p.date || "") || "",
                    so_tien: Number(p.tien) || Number(p.so_tien) || 0,
                    phuong_thuc: p.hinh_thuc || p.phuong_thuc || 'Tiền mặt'
                }));
            } else if (Number(obj.da_thu) > 0) {
                parsedHistory = [{
                    ngay: ngayTaoChuan,
                    so_tien: Number(obj.da_thu),
                    phuong_thuc: 'Tiền mặt'
                }];
            }

            // Đơn thiếu ngày tạo trên Sheet: suy ngày đăng ký từ chính dữ liệu của đơn —
            // lấy ngày SỚM NHẤT trong lịch sử thu tiền / tiến độ màu (đăng ký luôn xảy ra
            // trước khi thu tiền/giao hàng). Nếu không có ngày nào thì mới fallback sang ts (Date.now()),
            // card sẽ luôn hiện ngày hôm nay và trôi lên đầu danh sách mỗi lần tải.
            if (!ngayTaoChuan) {
                const candidateDates = [];
                parsedHistory.forEach(p => {
                    if (isValidDateString(p.ngay)) candidateDates.push(p.ngay);
                });
                const progressMap = (obj.tien_do_san_pham && typeof obj.tien_do_san_pham === 'object') ? obj.tien_do_san_pham : {};
                Object.values(progressMap).forEach(det => {
                    if (!det || typeof det !== 'object') return;
                    ['ngay_nhan_tho', 'ngay_giao', 'ngay_gui_tien'].forEach(key => {
                        const d = parseToDDMMYYYY(det[key] || '');
                        if (isValidDateString(d)) candidateDates.push(d);
                    });
                });
                if (candidateDates.length > 0) {
                    const dateValue = (s) => {
                        const [dd, mm, yyyy] = s.split('/');
                        return Number(`${yyyy}${mm.padStart(2, '0')}${dd.padStart(2, '0')}`);
                    };
                    candidateDates.sort((a, b) => dateValue(a) - dateValue(b));
                    ngayTaoChuan = candidateDates[0];
                }
            }

            // Chuẩn hóa tiến độ màu: sheet cũ có cả ngay_giao_khach + giao_khach + ngay_giao
            // Thống nhất CHỈ DÙNG ngay_giao (xóa ngay_giao_khach, giao_khach).
            // gia_khach boolean = !!ngay_giao (có ngày là đã giao, không có là chưa).
            const normalizedChiTietMau = {};
            if (obj.tien_do_san_pham && typeof obj.tien_do_san_pham === 'object') {
                Object.entries(obj.tien_do_san_pham).forEach(([color, det]) => {
                    if (!det || typeof det !== 'object') {
                        normalizedChiTietMau[color] = { nhan_tho: false, ngay_nhan_tho: null, ngay_giao: null, gui_tien_tho: false, ngay_gui_tien: null };
                        return;
                    }
                    // Gộp: nếu có ngay_giao_khach mà chưa có ngay_giao thì dùng ngay_giao_khach
                    const ngayGiao = det.ngay_giao || det.ngay_giao_khach || null;
                    normalizedChiTietMau[color] = {
                        nhan_tho: !!det.nhan_tho,
                        ngay_nhan_tho: parseToDDMMYYYY(det.ngay_nhan_tho || '') || null,
                        ngay_giao: ngayGiao ? parseToDDMMYYYY(ngayGiao) : null,
                        gui_tien_tho: !!det.gui_tien_tho,
                        ngay_gui_tien: parseToDDMMYYYY(det.ngay_gui_tien || '') || null
                    };
                });
            }

            // Mapping sang Object chuẩn của app
            // id chỉ giữ ký tự an toàn (A-Za-z0-9_-) vì id được nhúng vào attribute onclick
            return {
                id: String(obj.id || '').replace(/[^A-Za-z0-9_-]/g, ''),
                type: type,
                ngay_tao: ngayTaoChuan,
                name: obj.ho_ten,
                gender: obj.gioi_tinh || null,
                group: obj.nhom_sinh_hoat,
                colors: obj.mau_sac ? obj.mau_sac.split(',').map(c => c.trim()).filter(c => c) : [],
                price: Number(obj.tong_tien) || 0,
                status: obj.trang_thai_tong || 'MỚI',
                // ts tính từ ngày đã chuẩn hóa (an toàn với mọi định dạng đầu vào)
                ts: (() => {
                    if (!ngayTaoChuan) return Date.now();
                    const [dd, mm, yyyy] = ngayTaoChuan.split('/');
                    const t = new Date(Number(yyyy), Number(mm) - 1, Number(dd)).getTime();
                    return isNaN(t) ? Date.now() : t;
                })(),
                chi_tiet_mau: normalizedChiTietMau,
                quantity: Number(obj.so_luong) || 1,
                delivered_quantity: obj.tien_do_giao_tui ? (Number(obj.tien_do_giao_tui.da_giao) || 0) : 0,
                lich_su_thanh_toan: parsedHistory
            };
        });
    } catch (error) {
        console.error("Lỗi khi parse dữ liệu:", error);
        return [];
    }
}

// 3. toISODateValue đã chuyển sang utils.js (dùng chung cho thống kê năm/tháng)

// 4. yyyy-mm-dd -> d/m/yyyy đúng định dạng cột tu_ngay/den_ngay trên Sheet
function isoToDMY(iso) {
    if (!iso) return '';
    const [y, m, d] = String(iso).split('-');
    if (!y || !m || !d) return String(iso);
    return `${Number(d)}/${Number(m)}/${y}`;
}

// 5. Chuyển đổi sheet GIA-AO-DAI sang model giá của app
function parseGiaAoDaiSheet(json) {
    try {
        const headers = json.table.cols.map(col => col ? col.label : '');
        return json.table.rows.map(row => {
            const obj = {};
            row.c.forEach((cell, i) => {
                const header = headers[i];
                if (!header) return;
                if (!cell) { obj[header] = ''; return; }
                // Ưu tiên giá trị hiển thị f ("1/1/2026") vì v của ô ngày là chuỗi "Date(2026,0,1)"
                obj[header] = (cell.f !== undefined && cell.f !== null && cell.f !== '') ? cell.f : cell.v;
            });
            return {
                // id chỉ giữ ký tự an toàn (A-Za-z0-9_-) vì id được nhúng vào attribute onclick
                id: String(obj.id || '').replace(/[^A-Za-z0-9_-]/g, ''),
                name: obj.ten_bang_gia || '',
                gender: obj.gioi_tinh || '',
                year: Number(obj.nam) || 0,
                startDate: toISODateValue(obj.tu_ngay),
                endDate: toISODateValue(obj.den_ngay),
                price: Number(obj.gia_tien) || 0,
                isActive: obj.hien_thi === 1 || obj.hien_thi === true || String(obj.hien_thi) === '1'
            };
        }).filter(p => p.id && p.name);
    } catch (error) {
        console.error("Lỗi khi parse bảng giá:", error);
        return [];
    }
}

// 6. Luồng chạy chính
async function fetchGoogleSheetData() {
    try {
        showToast('Đang tải dữ liệu từ hệ thống...', 'info');

        // Fetch song song 3 sheet: đơn áo dài, đơn túi, bảng giá
        const [aoDaiData, tuiData, giaData] = await Promise.all([
            fetchSheetDataJSONP(SHEET_AODAI),
            fetchSheetDataJSONP(SHEET_TUI),
            fetchSheetDataJSONP(SHEET_GIA)
        ]);

        const parsedAoDai = parseGoogleSheetObject(aoDaiData, 'aodai');
        const parsedTui = parseGoogleSheetObject(tuiData, 'tui');

        const allFetchedOrders = [...parsedAoDai, ...parsedTui];

        if (allFetchedOrders.length > 0) {
            orders = allFetchedOrders;
            saveData(); // Sync to local storage as fallback
            showToast(`Đã đồng bộ ${orders.length} đơn hàng!`);
        } else {
            loadLocalData();
            showToast('Không có dữ liệu trên Sheet, dùng dữ liệu cũ.', 'warning');
        }

        // Bảng giá: dùng dữ liệu sheet nếu có, giữ dữ liệu local nếu sheet rỗng/lỗi
        const parsedPrices = parseGiaAoDaiSheet(giaData);
        if (parsedPrices.length > 0) {
            prices = parsedPrices;
            savePrices();
        }
    } catch (error) {
        console.error("Lỗi khi tải dữ liệu:", error);
        loadLocalData();
        showToast('Lỗi mạng, đang dùng dữ liệu offline!', 'error');
    }
}
