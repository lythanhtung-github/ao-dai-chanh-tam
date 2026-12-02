// --- ORDERS LOGIC ---
function updateSearchClearButton() {
    const input = document.getElementById('search-input');
    const btn = document.getElementById('search-clear');
    if (!input || !btn) return;
    btn.classList.toggle('hidden', input.value.length === 0);
}

function clearSearchInput() {
    const input = document.getElementById('search-input');
    if (!input) return;
    input.value = '';
    updateSearchClearButton();
    currentPage = 1;
    renderOrders();
    input.focus();
}

function renderOrders() {
    const search = document.getElementById('search-input').value.toLowerCase();
    const yearFilter = document.getElementById('year-filter').value;
    const statusFilter = document.getElementById('status-filter').value;
    const paymentFilter = document.getElementById('payment-filter').value;
    const groupFilter = document.getElementById('group-filter').value;

    // Bộ lọc màu (chips) chỉ áp dụng cho đơn Áo dài
    const colorChips = document.getElementById('color-chips');
    if (colorChips) colorChips.classList.toggle('hidden', currentListType !== 'aodai');

    let filtered = orders.filter(o => o.type === currentListType && o.name.toLowerCase().includes(search));

    if (yearFilter !== 'ALL') {
        filtered = filtered.filter(o => getOrderYear(o) === yearFilter);
    }

    if (statusFilter === 'INCOMPLETE') {
        filtered = filtered.filter(o => o.status === 'MỚI' || o.status === 'ĐANG XỬ LÝ');
    } else if (statusFilter !== 'ALL') {
        filtered = filtered.filter(o => o.status === statusFilter);
    }

    if (groupFilter !== 'ALL') {
        filtered = filtered.filter(o => o.group === groupFilter);
    }

    if (colorFilterSelection.length > 0 && currentListType === 'aodai') {
        filtered = filtered.filter(o => (o.colors || []).some(c => colorFilterSelection.includes(c)));
    }

    if (paymentFilter !== 'ALL') {
        filtered = filtered.filter(o => {
            const paid = getPaidAmount(o);
            if (paymentFilter === 'UNPAID') return paid === 0;
            if (paymentFilter === 'PARTIAL') return paid > 0 && paid < (Number(o.price) || 0);
            if (paymentFilter === 'OWED') return paid < (Number(o.price) || 0);
            if (paymentFilter === 'PAID') return paid >= (Number(o.price) || 0);
            return true;
        });
    }

    sortFilteredOrders(filtered);

    // Pagination Logic
    const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filtered.length);
    const paginatedOrders = filtered.slice(startIndex, endIndex);

    const mobileContainer = document.getElementById('mobile-order-list');
    const desktopBody = document.getElementById('desktop-order-tbody');
    const emptyState = document.getElementById('empty-state');
    const thProductLabel = document.getElementById('th-product-label');
    const paginationInfo = document.getElementById('pagination-info');
    const summaryBar = document.getElementById('orders-summary');
    // Bảng desktop: giữ class gốc "hidden md:block" (mobile chỉ thấy card),
    // chỉ bật/tắt "md:hidden" để  everywhere khi danh sách rỗng
    const tableWrap = desktopBody.parentElement.parentElement;

    // Update Table Header based on type (span bên trong nút sort của th)
    if (thProductLabel) thProductLabel.innerText = currentListType === 'aodai' ? 'Màu áo' : 'Số lượng túi';
    updateSortHeaderStyles();
    updateColorChipStyles();

    // Thanh tổng hợp theo đúng phạm vi đang lọc
    if (summaryBar) {
        if (filtered.length === 0) {
            summaryBar.classList.add('hidden');
        } else {
            const totalValue = filtered.reduce((s, o) => s + (Number(o.price) || 0), 0);
            const totalPaid = filtered.reduce((s, o) => s + getPaidAmount(o), 0);
            document.getElementById('summary-count').innerText = filtered.length;
            document.getElementById('summary-total').innerText = formatMoney(totalValue);
            document.getElementById('summary-paid').innerText = formatMoney(totalPaid);
            document.getElementById('summary-debt').innerText = formatMoney(Math.max(0, totalValue - totalPaid));
            summaryBar.classList.remove('hidden');
        }
    }

    mobileContainer.innerHTML = '';
    desktopBody.innerHTML = '';
    document.getElementById('pagination-controls').innerHTML = '';
    document.getElementById('pagination-controls-top').innerHTML = '';

    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
        mobileContainer.classList.add('hidden');
        tableWrap.classList.add('md:hidden');
        if (paginationInfo) paginationInfo.innerText = '';
        // Add empty state row inside desktop tbody
        desktopBody.innerHTML = `
            <tr>
                <td colspan="7" style="padding: 48px 16px; text-align: center; color: #64748B;">
                    <div class="flex flex-col items-center gap-2">
                        <i class="fa-regular fa-folder-open text-2xl text-slate-300"></i>
                        <span>Không tìm thấy đơn hàng nào phù hợp với bộ lọc hiện tại</span>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    emptyState.classList.add('hidden');
    mobileContainer.classList.remove('hidden');
    tableWrap.classList.remove('md:hidden');
    
    if (paginationInfo) {
        paginationInfo.innerText = `Hiển thị ${startIndex + 1} - ${endIndex} trên tổng số ${filtered.length} đơn hàng`;
    }

    // Gom HTML vào mảng rồi gán 1 lần (tránh nối innerHTML trong vòng lặp)
    const mobileRows = [];
    const desktopRows = [];

    paginatedOrders.forEach(order => {
        const style = STATUS_STYLES[order.status] || STATUS_STYLES['MỚI'];
        const paid = getPaidAmount(order);

        // Dữ liệu đến từ Google Sheet -> luôn escape trước khi nhúng vào HTML
        const escName = escapeHtml(order.name);
        const escGroup = escapeHtml(order.group);
        const escGender = escapeHtml(order.gender || '');
        const escStatus = escapeHtml(order.status);
        // Ngày đăng ký: chuẩn hóa mọi định dạng từ sheet (dd/mm/yyyy, yyyy-mm-dd...),
        // nếu vẫn không hợp lệ thì suy từ ts, cuối cùng mới dùng fallback
        const parsedNgayTao = parseToDDMMYYYY(order.ngay_tao || '');
        const displayDate = isValidDateString(parsedNgayTao)
            ? parsedNgayTao
            : (order.ts ? new Date(order.ts).toLocaleDateString('vi-VN') : '01/01/2026');
        const escDate = escapeHtml(displayDate);

        let productInfoMobile = '';
        let productInfoDesktop = '';
        let progressText = '';

        if (order.type === 'aodai') {
            const colorDots = (order.colors || []).map(c => `<span class="w-3 h-3 rounded-full ${COLOR_MAP[c] || 'bg-slate-300'} shadow-sm inline-block border border-slate-100"></span>`).join('');
            const delivered = (order.colors || []).filter(c => order.chi_tiet_mau[c]?.giao_khach).length;
            const totalColors = (order.colors || []).length;

            productInfoMobile = `<div class="flex items-center gap-2"><span class="text-[12px] font-bold text-slate-700">${totalColors} Áo dài</span><div class="flex gap-1">${colorDots}</div></div>`;
            productInfoDesktop = `<div class="flex gap-1 mb-1">${colorDots}</div>`;
            progressText = `${delivered}/${totalColors}`;
        } else {
            productInfoMobile = `<div class="flex items-center gap-1.5 text-[12px] font-bold text-slate-700"><i class="fa-solid fa-bag-shopping text-amber-500"></i> ${Number(order.quantity) || 0} Túi</div>`;
            productInfoDesktop = `<div class="font-bold text-slate-800">${Number(order.quantity) || 0} túi</div>`;
            progressText = `${order.delivered_quantity || 0}/${order.quantity}`;
        }

        // Mobile Card
        mobileRows.push(`
            <article class="card p-4 hover:shadow-card-hover transition-shadow cursor-pointer flex flex-col gap-3" onclick="openOrderDetail('${order.id}')" role="button" tabindex="0" aria-label="Xem chi tiết đơn ${escName}">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-start gap-2">
                            <h4 class="font-semibold text-text-primary text-base" style="overflow-wrap: break-word; line-height: 1.3;">${escName}</h4>
                            ${order.gender === 'Nữ' ? '<span class="w-2 h-2 rounded-full bg-rose-400 flex-shrink-0" style="margin-top: 7px;" title="Nữ"></span>' : (order.gender === 'Nam' ? '<span class="w-2 h-2 rounded-full bg-teal-400 flex-shrink-0" style="margin-top: 7px;" title="Nam"></span>' : '')}
                        </div>
                    </div>
                    <span class="flex-shrink-0 badge ${style.bg.replace('bg-', 'bg-').replace('text-', 'text-')} ${style.text} text-xs font-medium px-2.5 py-1">
                        ${escStatus}
                    </span>
                </div>

                <!-- Nhóm + ngày trên cùng 1 hàng (nhóm chữ nhỏ, tràn thì lược bớt) -->
                <div class="flex items-center justify-between gap-2 text-xs text-slate-500" style="margin-top: -6px;">
                    <span class="flex items-center gap-1.5 min-w-0">
                        <i class="fa-solid fa-users text-[10px] text-slate-400 flex-shrink-0"></i>
                        <span class="truncate">${escGroup}</span>
                    </span>
                    <span class="flex items-center gap-1 flex-shrink-0 text-slate-400 tabular-nums">
                        <i class="fa-regular fa-calendar"></i>${escDate}
                    </span>
                </div>

                <div class="h-px bg-slate-100"></div>

                <div class="flex justify-between items-center pt-1">
                    <div class="space-y-1.5">
                        ${productInfoMobile}
                        <div class="text-xs font-medium text-text-secondary flex items-center gap-1">
                            <i class="fa-solid fa-truck-fast text-slate-400 w-4"></i>Giao: <span class="text-text-primary font-semibold tabular-nums">${progressText}</span>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="font-bold text-text-primary tabular-nums leading-none mb-1">${formatMoney(order.price)}</div>
                        <div class="text-xs font-semibold ${paid >= order.price ? 'text-emerald-500' : (paid > 0 ? 'text-amber-500' : 'text-slate-400')}">
                            ${paid >= order.price ? '<i class="fa-solid fa-check mr-1"></i>Đã thu đủ' : (paid > 0 ? `Đã thu: ${formatMoney(paid)}` : 'Chưa thu tiền')}
                        </div>
                    </div>
                </div>
            </article>
        `);

        // Desktop Table Row - Modern
        desktopRows.push(`
            <tr class="hover:bg-slate-50/50 transition-colors cursor-pointer" onclick="openOrderDetail('${order.id}')">
                <td class="px-4 py-3.5">
                    <div class="font-medium text-text-primary">${escName}</div>
                    ${order.gender ? `<div class="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><span class="w-1.5 h-1.5 rounded-full ${order.gender === 'Nữ' ? 'bg-rose-400' : 'bg-teal-400'}"></span>${escGender}</div>` : ''}
                </td>
                <td class="px-4 py-3.5 text-xs text-slate-500 font-medium tabular-nums whitespace-nowrap">${escDate}</td>
                <td class="px-4 py-3.5 text-sm text-text-secondary">${escGroup}</td>
                <td class="px-4 py-3.5">
                    ${productInfoDesktop}
                    <div class="text-xs text-slate-500 tabular-nums mt-0.5">${progressText}</div>
                </td>
                <td class="px-4 py-3.5">
                    <div class="font-semibold text-text-primary tabular-nums">${formatMoney(order.price)}</div>
                    <div class="text-xs tabular-nums ${paid >= order.price ? 'text-emerald-500 font-semibold' : 'text-slate-500'}">Đã thu: ${formatMoney(paid)}</div>
                </td>
                <td class="px-4 py-3.5">
                    <span class="badge ${style.bg.replace('bg-', 'bg-').replace('text-', 'text-')} ${style.text} text-xs font-medium px-2.5 py-1">
                        ${escStatus}
                    </span>
                </td>
                <td class="px-4 py-3.5 text-right">
                    <button onclick="event.stopPropagation(); openOrderDetail('${order.id}')" class="btn-ghost btn-sm text-teal-600 hover:bg-teal-50" aria-label="Xem chi tiết ${escName}">
                        <i class="fa-solid fa-eye text-sm"></i>
                    </button>
                </td>
            </tr>
        `);
    });

    mobileContainer.innerHTML = mobileRows.join('');
    desktopBody.innerHTML = desktopRows.join('');

    renderPaginationControls(totalPages);
}

function renderPaginationControls(totalPages) {
    // Render đồng bộ vào 2 vị trí: trên đầu danh sách và dưới cùng
    const containers = [
        document.getElementById('pagination-controls-top'),
        document.getElementById('pagination-controls')
    ].filter(Boolean);

    containers.forEach(c => { c.innerHTML = ''; });
    if (totalPages <= 1) return;
    containers.forEach(c => fillPaginationContainer(c, totalPages));
}

function fillPaginationContainer(controlsContainer, totalPages) {
    // Prev Button
    const prevBtn = document.createElement('button');
    prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
    prevBtn.setAttribute('aria-label', 'Trang trước');
    prevBtn.className = `w-11 h-11 md:w-9 md:h-9 rounded-lg flex items-center justify-center font-semibold text-sm tabular-nums transition-colors ${currentPage === 1 ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border border-slate-300/70 text-slate-600 hover:border-slate-400 hover:bg-slate-50 active:bg-slate-100'}`;
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => {
        if(currentPage > 1) {
            currentPage--;
            renderOrders();
            document.getElementById('page-content').scrollTop = 0;
        }
    };
    controlsContainer.appendChild(prevBtn);

    // Page Numbers
    let startPage = Math.max(1, currentPage - 1);
    let endPage = Math.min(totalPages, currentPage + 1);

    if (currentPage === 1) endPage = Math.min(totalPages, 3);
    if (currentPage === totalPages) startPage = Math.max(1, totalPages - 2);

    if (startPage > 1) {
        controlsContainer.appendChild(createPageBtn(1));
        if (startPage > 2) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'text-slate-400 font-bold px-1';
            ellipsis.innerText = '...';
            controlsContainer.appendChild(ellipsis);
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        controlsContainer.appendChild(createPageBtn(i));
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            const ellipsis = document.createElement('span');
            ellipsis.className = 'text-slate-400 font-bold px-1';
            ellipsis.innerText = '...';
            controlsContainer.appendChild(ellipsis);
        }
        controlsContainer.appendChild(createPageBtn(totalPages));
    }

    // Next Button
    const nextBtn = document.createElement('button');
    nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
    nextBtn.setAttribute('aria-label', 'Trang sau');
    nextBtn.className = `w-11 h-11 md:w-9 md:h-9 rounded-lg flex items-center justify-center font-semibold text-sm tabular-nums transition-colors ${currentPage === totalPages ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-white border border-slate-300/70 text-slate-600 hover:border-slate-400 hover:bg-slate-50 active:bg-slate-100'}`;
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => {
        if(currentPage < totalPages) {
            currentPage++;
            renderOrders();
            document.getElementById('page-content').scrollTop = 0;
        }
    };
    controlsContainer.appendChild(nextBtn);
}

function createPageBtn(page) {
    const btn = document.createElement('button');
    btn.innerText = page;
    btn.className = `w-11 h-11 md:w-9 md:h-9 rounded-lg flex items-center justify-center font-semibold text-sm tabular-nums transition-colors ${currentPage === page ? 'bg-sky-600 text-white' : 'bg-white border border-slate-300/70 text-slate-600 hover:border-slate-400 hover:bg-slate-50 active:bg-slate-100'}`;
    btn.onclick = () => {
        if (currentPage !== page) {
            currentPage = page;
            renderOrders();
            document.getElementById('page-content').scrollTop = 0;
        }
    };
    return btn;
}

// --- SORT THEO CỘT ---
const SORT_COLUMNS = ['name', 'date', 'group', 'product', 'price', 'status'];

function sortOrders(key) {
    if (currentSort.key !== key) {
        currentSort = { key, dir: 'asc' };      // lần 1: tăng dần
    } else if (currentSort.dir === 'asc') {
        currentSort.dir = 'desc';               // lần 2: giảm dần
    } else {
        currentSort = { key: null, dir: 'asc' }; // lần 3: về mặc định (mới nhất)
    }
    currentPage = 1;
    renderOrders();
}

function sortFilteredOrders(filtered) {
    if (!currentSort.key) {
        filtered.sort((a, b) => b.ts - a.ts);
        return;
    }
    const dir = currentSort.dir === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
        switch (currentSort.key) {
            case 'name':
                return dir * (a.name || '').localeCompare(b.name || '', 'vi');
            case 'group':
                return dir * (a.group || '').localeCompare(b.group || '', 'vi');
            case 'date':
                return dir * (getOrderDateValue(a) - getOrderDateValue(b));
            case 'product':
                return dir * (getProductCount(a) - getProductCount(b));
            case 'price':
                return dir * ((Number(a.price) || 0) - (Number(b.price) || 0));
            case 'status': {
                // Thứ tự: MỚI < ĐANG XỬ LÝ < HOÀN TẤT < HỦY
                let ia = ALL_STATUSES.indexOf(a.status); if (ia === -1) ia = ALL_STATUSES.length;
                let ib = ALL_STATUSES.indexOf(b.status); if (ib === -1) ib = ALL_STATUSES.length;
                return dir * (ia - ib);
            }
            default:
                return b.ts - a.ts;
        }
    });
}

function getProductCount(order) {
    return order.type === 'aodai' ? (order.colors || []).length : (Number(order.quantity) || 0);
}

function updateSortHeaderStyles() {
    SORT_COLUMNS.forEach(key => {
        const icon = document.getElementById(`sort-icon-${key}`);
        if (!icon) return;
        if (currentSort.key === key) {
            const asc = currentSort.dir === 'asc';
            icon.className = `fa-solid ${asc ? 'fa-sort-up' : 'fa-sort-down'} text-[10px] text-sky-600`;
        } else {
            icon.className = 'fa-solid fa-sort text-[10px] text-slate-300';
        }
    });
}

// --- CHIPS LỌC MÀU (đơn có BẤT KỲ màu nào được chọn) ---
function toggleColorChip(color) {
    const i = colorFilterSelection.indexOf(color);
    if (i > -1) {
        colorFilterSelection.splice(i, 1);
    } else {
        colorFilterSelection.push(color);
    }
    currentPage = 1;
    renderOrders();
}

function updateColorChipStyles() {
    COLOR_CHIP_IDS.forEach(({ color, id }) => {
        const chip = document.getElementById(id);
        if (!chip) return;
        const active = colorFilterSelection.includes(color);
        chip.className = `badge whitespace-nowrap flex-shrink-0 flex items-center gap-1.5 ${active ? 'bg-teal-500 text-white border-teal-500' : 'bg-white border border-slate-200 text-text-secondary hover:border-teal-300 hover:text-teal-500'}`;
    });
}

// Mở danh sách đơn đã lọc sẵn (bấm từ thẻ thống kê trên dashboard)
function openFilteredOrders(listType, { status, payment } = {}) {
    if (status) document.getElementById('status-filter').value = status;
    if (payment) document.getElementById('payment-filter').value = payment;
    switchTab(`orders-${listType}`);
}

// --- POPULATE & RESET FILTERS ---
function populateOrderFilterYears() {
    const yearSelect = document.getElementById('year-filter');
    if (!yearSelect) return;
    const currentVal = yearSelect.value || '2026';

    yearSelect.innerHTML = '<option value="ALL">Tất cả năm</option>';

    const years = new Set(['2026']);
    orders.forEach(o => {
        years.add(getOrderYear(o));
    });

    Array.from(years).sort((a,b) => b - a).forEach(y => {
        yearSelect.innerHTML += `<option value="${y}">Năm ${y}</option>`;
    });

    if (Array.from(years).includes(currentVal)) {
        yearSelect.value = currentVal;
    } else {
        yearSelect.value = 'ALL';
    }
}

function resetFilters() {
    // Đặt lại các input/select
    document.getElementById('search-input').value = '';
    document.getElementById('status-filter').value = 'INCOMPLETE';
    document.getElementById('payment-filter').value = 'ALL';
    document.getElementById('group-filter').value = 'ALL';
    colorFilterSelection = [];
    updateSearchClearButton();

    // Xử lý riêng cho năm (đưa về 2026 nếu có)
    const yearSelect = document.getElementById('year-filter');
    if (yearSelect) {
        const has2026 = Array.from(yearSelect.options).some(opt => opt.value === '2026');
        yearSelect.value = has2026 ? '2026' : 'ALL';
    }

    // Xóa luôn trạng thái sort, trở về mặc định (mới nhất)
    currentSort = { key: null, dir: 'asc' };

    // Trở về trang đầu tiên và render lại
    currentPage = 1;
    renderOrders();
}

