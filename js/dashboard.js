// --- DASHBOARD LOGIC ---
function renderDashboard() {
    const activeOrders = orders.filter(o => o.status !== 'HỦY');
    
    // Stats: Áo Dài
    const adOrders = activeOrders.filter(o => o.type === 'aodai');
    document.getElementById('stat-ad-total').innerText = adOrders.length;
    document.getElementById('stat-ad-completed').innerText = adOrders.filter(o => o.status === 'HOÀN TẤT').length;
    
    const adExpected = adOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);
    const adCollected = adOrders.reduce((sum, o) => sum + getPaidAmount(o), 0);
    document.getElementById('stat-ad-collected').innerText = formatMoney(adCollected);
    document.getElementById('stat-ad-remaining').innerText = formatMoney(Math.max(0, adExpected - adCollected));
    updateAdTrends(adOrders);
    
    document.getElementById('stat-female').innerText = adOrders.filter(o => o.gender === 'Nữ').length;
    document.getElementById('stat-male').innerText = adOrders.filter(o => o.gender === 'Nam').length;

    // Thanh tỉ lệ giới tính (thanh Nữ chiếm % còn lại là nền Nam — HTML chỉ có 1 thanh)
    const femaleCount = adOrders.filter(o => o.gender === 'Nữ').length;
    const maleCount = adOrders.filter(o => o.gender === 'Nam').length;
    const genderTotal = femaleCount + maleCount;
    const femalePct = genderTotal ? Math.round((femaleCount / genderTotal) * 100) : 50;
    // Trước đây dòng set "gender-male-bar" (không tồn tại trong HTML) làm renderDashboard
    // văng lỗi giữa chừng — toàn bộ phần phía sau (túi, tiến độ, doanh thu theo năm) không render
    const femaleBar = document.getElementById('gender-female-bar');
    if (femaleBar) femaleBar.style.width = femalePct + '%';
    const femalePctEl = document.getElementById('gender-female-pct');
    if (femalePctEl) femalePctEl.innerText = femalePct + '%';
    const malePctEl = document.getElementById('gender-male-pct');
    if (malePctEl) malePctEl.innerText = (100 - femalePct) + '%';

    // Stats: Túi
    const bagOrders = activeOrders.filter(o => o.type === 'tui');
    const totalBagsOrdered = bagOrders.reduce((sum, o) => sum + (Number(o.quantity) || 0), 0);
    const totalBagsDelivered = bagOrders.reduce((sum, o) => sum + (Number(o.delivered_quantity) || 0), 0);
    
    document.getElementById('stat-bag-total').innerText = totalBagsOrdered;
    document.getElementById('stat-bag-delivered').innerText = totalBagsDelivered;
    
    const bagExpected = bagOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);
    const bagCollected = bagOrders.reduce((sum, o) => sum + getPaidAmount(o), 0);
    document.getElementById('stat-bag-collected').innerText = formatMoney(bagCollected);
    document.getElementById('stat-bag-remaining').innerText = formatMoney(Math.max(0, bagExpected - bagCollected));

    // Progress Bars (Ao Dai only to keep it clean)
    const counts = {};
    ALL_STATUSES.forEach(s => counts[s] = 0);
    adOrders.forEach(o => { if(counts[o.status] !== undefined) counts[o.status]++ });

    const container = document.getElementById('status-progress');
    const progressRows = [];

    const statusIcons = {
        'MỚI': 'fa-asterisk',
        'ĐANG XỬ LÝ': 'fa-spinner',
        'HOÀN TẤT': 'fa-check-double',
        'HỦY': 'fa-xmark'
    };

    STATUS_FLOW.forEach(status => {
        const count = counts[status];
        const pct = adOrders.length ? (count / adOrders.length) * 100 : 0;
        const color = STATUS_STYLES[status].bar;
        const icon = statusIcons[status] || 'fa-circle';

        progressRows.push(`
            <div>
                <div class="flex justify-between text-xs font-medium mb-1">
                    <span class="text-slate-700 flex items-center gap-1.5"><i class="fa-solid ${icon} text-[10px]"></i>${escapeHtml(status)}</span>
                    <span class="text-slate-500 font-sans tabular-nums">${count}</span>
                </div>
                <div class="w-full bg-slate-100 rounded-full h-2">
                    <div class="${color} h-2 rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                </div>
            </div>
        `);
    });

    // Hàng "HỦY" bổ sung (ngoài STATUS_FLOW): mẫu số là tổng đơn áo dài gồm cả hủy
    const cancelledAodai = orders.filter(o => o.type === 'aodai' && o.status === 'HỦY').length;
    if (cancelledAodai > 0) {
        const totalAodai = adOrders.length + cancelledAodai;
        const pct = (cancelledAodai / totalAodai) * 100;
        progressRows.push(`
            <div>
                <div class="flex justify-between text-xs font-medium mb-1">
                    <span class="text-rose-600 flex items-center gap-1.5"><i class="fa-solid ${statusIcons['HỦY']} text-[10px]"></i>HỦY</span>
                    <span class="text-slate-500 font-sans tabular-nums">${cancelledAodai}</span>
                </div>
                <div class="w-full bg-slate-100 rounded-full h-2">
                    <div class="${STATUS_STYLES['HỦY'].bar} h-2 rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                </div>
            </div>
        `);
    }
    container.innerHTML = progressRows.join('');

    renderYearlyStats();
    renderColorStats();
    renderCancelledOrders();
}

// --- DOANH THU THEO NAM (tách riêng để bộ lọc năm trên card cập nhật không phải render lại cả dashboard) ---
// Năm lấy từ ngay_tao; đơn thiếu ngày xếp riêng "Không rõ ngày"
// thay vì nhét vào năm hiện tại (trước đây làm doanh thu năm hiện tại bị đội lên)
function renderYearlyStats() {
    const activeOrders = orders.filter(o => o.status !== 'HỦY');
    const yearlyData = {};
    activeOrders.forEach(o => {
        const year = getOrderYearStrict(o) || 'UNKNOWN';
        if (!yearlyData[year]) {
            yearlyData[year] = {
                aodai: { count: 0, total: 0, collected: 0 },
                tui: { count: 0, total: 0, collected: 0 }
            };
        }
        const paid = getPaidAmount(o);
        if (o.type === 'aodai') {
            yearlyData[year].aodai.count++;
            yearlyData[year].aodai.total += (Number(o.price) || 0);
            yearlyData[year].aodai.collected += paid;
        } else {
            yearlyData[year].tui.count++;
            yearlyData[year].tui.total += (Number(o.price) || 0);
            yearlyData[year].tui.collected += paid;
        }
    });

    const yearlyContainer = document.getElementById('yearly-stats-container');
    const yearCards = [];

    // Năm mới nhất lên đầu; nhóm "Không rõ ngày" (UNKNOWN) xuống cuối
    const years = Object.keys(yearlyData).sort((a, b) => {
        if (a === 'UNKNOWN') return 1;
        if (b === 'UNKNOWN') return -1;
        return b - a;
    });

    // Điền bộ lọc năm trên card Doanh thu theo năm (trước đây select chỉ có "Tất cả năm", không tác dụng)
    const yearSelect = document.getElementById('revenue-year-filter');
    if (yearSelect) {
        const current = yearSelect.value || 'ALL';
        yearSelect.innerHTML = '<option value="ALL">Tất cả năm</option>' + years.map(y =>
            `<option value="${escapeHtml(y)}">${y === 'UNKNOWN' ? 'Không rõ ngày' : 'Năm ' + escapeHtml(y)}</option>`).join('');
        yearSelect.value = (current === 'ALL' || years.includes(current)) ? current : 'ALL';
    }
    const yearFilter = yearSelect ? yearSelect.value : 'ALL';

    if (years.length === 0) {
        yearlyContainer.innerHTML = '<p class="text-sm text-slate-500 italic text-center py-4">Chưa có dữ liệu thống kê</p>';
    } else {
        years.forEach(year => {
            if (yearFilter !== 'ALL' && year !== yearFilter) return;
            const data = yearlyData[year];
            const adRemaining = Math.max(0, data.aodai.total - data.aodai.collected);
            const tuiRemaining = Math.max(0, data.tui.total - data.tui.collected);
            const totalCount = data.aodai.count + data.tui.count;
            const isUnknown = year === 'UNKNOWN';
            const yearLabel = isUnknown ? 'Không rõ ngày' : `Năm ${escapeHtml(year)}`;
            const yearTitle = isUnknown
                ? `<h4 class="font-sans text-xl font-bold text-slate-500">Không rõ ngày <i class="fa-regular fa-circle-question text-sm text-slate-300" title="Đơn hàng thiếu ngày tạo trên Sheet"></i></h4>`
                : `<h4 class="font-sans text-xl font-bold text-slate-900">${yearLabel}</h4>`;

            yearCards.push(`
                <div class="py-5 border-b border-slate-200/70">
                    <div class="flex items-baseline justify-between mb-4">
                        ${yearTitle}
                        <span class="text-xs font-medium text-slate-400 font-sans tabular-nums">${totalCount} đơn</span>
                    </div>

                    <div class="grid sm:grid-cols-2 gap-x-10 gap-y-4 text-sm">
                        <!-- Áo Dài -->
                        <div class="sm:border-r sm:border-dashed sm:border-slate-300/70 sm:pr-10">
                            <div class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 mb-2"><i class="fa-solid fa-shirt"></i>Áo Dài <span class="text-slate-400 font-medium normal-case tracking-normal">· ${data.aodai.count} đơn</span></div>
                            <div class="flex justify-between items-baseline">
                                <span class="text-slate-500">Doanh thu</span>
                                <span class="font-sans font-bold tabular-nums text-slate-900">${formatMoney(data.aodai.total)}</span>
                            </div>
                            <div class="flex justify-between items-baseline mt-1.5">
                                <span class="text-slate-500">Đã thu / Còn nợ</span>
                                <span class="tabular-nums font-sans"><span class="text-emerald-700 font-medium">${formatMoney(data.aodai.collected)}</span> <span class="text-slate-300 mx-0.5">/</span> <span class="text-rose-600 font-medium">${formatMoney(adRemaining)}</span></span>
                            </div>
                        </div>

                        <!-- Túi -->
                        <div>
                            <div class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700 mb-2"><i class="fa-solid fa-bag-shopping"></i>Túi <span class="text-slate-400 font-medium normal-case tracking-normal">· ${data.tui.count} đơn</span></div>
                            <div class="flex justify-between items-baseline">
                                <span class="text-slate-500">Doanh thu</span>
                                <span class="font-sans font-bold tabular-nums text-slate-900">${formatMoney(data.tui.total)}</span>
                            </div>
                            <div class="flex justify-between items-baseline mt-1.5">
                                <span class="text-slate-500">Đã thu / Còn nợ</span>
                                <span class="tabular-nums font-sans"><span class="text-emerald-700 font-medium">${formatMoney(data.tui.collected)}</span> <span class="text-slate-300 mx-0.5">/</span> <span class="text-rose-600 font-medium">${formatMoney(tuiRemaining)}</span></span>
                            </div>
                        </div>
                    </div>
                </div>
            `);
        });
        yearlyContainer.innerHTML = yearCards.join('');
    }
}

// Điền danh sách năm vào bộ lọc thống kê màu (trước đây select chỉ có "Tất cả năm")
function populateColorStatYears() {
    const select = document.getElementById('color-stat-year');
    if (!select) return;
    const current = select.value || 'ALL';

    const years = new Set();
    orders.forEach(o => {
        if (o.type !== 'aodai' || o.status === 'HỦY') return;
        const y = getOrderYearStrict(o);
        if (y) years.add(y);
    });

    const sorted = Array.from(years).sort((a, b) => b - a);
    select.innerHTML = '<option value="ALL">Tất cả năm</option>' +
        sorted.map(y => `<option value="${y}">Năm ${y}</option>`).join('');

    select.value = (current === 'ALL' || sorted.includes(current)) ? current : 'ALL';
}

function renderColorStats() {
    populateColorStatYears();
    const yearFilter = document.getElementById('color-stat-year').value;
    const monthFilter = document.getElementById('color-stat-month').value;
    const hasDateFilter = yearFilter !== 'ALL' || monthFilter !== 'ALL';

    const activeOrders = orders.filter(o => o.type === 'aodai' && o.status !== 'HỦY');

    const stats = {
        'CAM': { 'Nữ': 0, 'Nam': 0 },
        'LAM': { 'Nữ': 0, 'Nam': 0 },
        'VÀNG': { 'Nữ': 0, 'Nam': 0 }
    };

    let totalShirts = 0;

    activeOrders.forEach(o => {
        // Lọc theo năm/tháng tính từ ngay_tao; đơn thiếu ngày chỉ tính khi không lọc
        if (hasDateFilter) {
            if (yearFilter !== 'ALL' && getOrderYearStrict(o) !== yearFilter) return;
            if (monthFilter !== 'ALL' && getOrderMonthStrict(o) !== monthFilter) return;
        }

        // Chỉ đếm giới tính biết trước để không sinh NaN khi dữ liệu lạ
        const gender = (o.gender === 'Nữ' || o.gender === 'Nam') ? o.gender : null;
        if (!gender) return;

        (o.colors || []).forEach(colorRaw => {
            const color = String(colorRaw).trim().toUpperCase();
            if (stats[color] && stats[color][gender] !== undefined) {
                stats[color][gender]++;
                totalShirts++;
            }
        });
    });
    
    const container = document.getElementById('color-stats-container');
    container.innerHTML = '';
    
    ['CAM', 'LAM', 'VÀNG'].forEach(color => {
        const nu = stats[color]['Nữ'];
        const nam = stats[color]['Nam'];
        const total = nu + nam;
        const iconColor = COLOR_MAP[color];

        container.innerHTML += `
            <div class="py-3.5 flex justify-between items-center">
                <div class="flex items-center gap-3">
                    <span class="w-3.5 h-3.5 rounded-full flex-shrink-0 ring-2 ring-white shadow ${iconColor}"></span>
                    <span class="font-semibold text-slate-800 text-sm">Màu ${color}</span>
                </div>
                <div class="flex items-center gap-5 md:gap-8 text-sm">
                    <span class="text-slate-500 text-xs">Nữ <span class="font-semibold text-rose-600 font-sans tabular-nums ml-0.5 text-sm">${nu}</span></span>
                    <span class="text-slate-500 text-xs">Nam <span class="font-semibold text-blue-600 font-sans tabular-nums ml-0.5 text-sm">${nam}</span></span>
                    <span class="font-sans text-lg font-bold text-slate-900 tabular-nums w-9 text-right">${total}</span>
                </div>
            </div>
        `;
    });

    container.innerHTML += `
        <div class="pt-3 mt-1 border-t border-slate-200/70 flex justify-between items-center">
            <span class="text-sm text-slate-500"><i class="fa-solid fa-shirt text-slate-300 mr-2"></i>Tổng cộng tất cả áo</span>
            <span class="font-sans text-xl font-bold text-slate-900 tabular-nums">${totalShirts}</span>
        </div>
    `;
}


// --- TREND "so với tháng trước" (trước đây là placeholder "0%" cứng) ---
// So sánh cohort đơn Áo Dài theo tháng NGAY_TAO: tháng này vs tháng trước.
// Đơn thiếu ngày tạo không thuộc tháng nào nên không tính vào so sánh.
function monthKeyOfOrder(order) {
    const iso = toISODateValue(order.ngay_tao);
    return iso ? iso.slice(0, 7) : null; // yyyy-mm
}

function adCohortStats(sourceOrders, monthKeyVal) {
    const inMonth = sourceOrders.filter(o => monthKeyOfOrder(o) === monthKeyVal);
    const total = inMonth.reduce((s, o) => s + (Number(o.price) || 0), 0);
    const collected = inMonth.reduce((s, o) => s + getPaidAmount(o), 0);
    return {
        count: inMonth.length,
        completed: inMonth.filter(o => o.status === 'HOÀN TẤT').length,
        collected,
        remaining: Math.max(0, total - collected)
    };
}

function trendPct(cur, prev) {
    if (prev === 0) return cur > 0 ? 'Mới' : '0%';
    const pct = Math.round((cur - prev) / prev * 100);
    return (pct > 0 ? '+' : '') + pct + '%';
}

function updateAdTrends(adOrders) {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    const cur = adCohortStats(adOrders, thisMonth);
    const prev = adCohortStats(adOrders, prevMonth);
    [
        ['stat-ad-total-trend', trendPct(cur.count, prev.count)],
        ['stat-ad-completed-trend', trendPct(cur.completed, prev.completed)],
        ['stat-ad-collected-trend', trendPct(cur.collected, prev.collected)],
        ['stat-ad-remaining-trend', trendPct(cur.remaining, prev.remaining)]
    ].forEach(([id, text]) => {
        const el = document.getElementById(id);
        if (el) el.innerText = text;
    });
}

// --- ĐƠN BỊ HỦY ---
// Danh sách đơn đã hủy (áo dài + túi), mới nhất lên đầu
function renderCancelledOrders() {
    const container = document.getElementById('cancelled-orders-container');
    const countEl = document.getElementById('cancelled-orders-count');
    if (!container || !countEl) return;

    const cancelled = orders
        .filter(o => o.status === 'HỦY')
        .sort((a, b) => getOrderDateValue(b) - getOrderDateValue(a));

    countEl.innerText = `${cancelled.length} đơn`;

    if (cancelled.length === 0) {
        container.innerHTML = '<p class="text-sm text-slate-500 italic text-center" style="padding-top: 28px; padding-bottom: 28px;"><i class="fa-solid fa-circle-check text-emerald-400 mr-2"></i>Không có đơn bị hủy</p>';
        return;
    }

    // Chỉ liệt kê tối đa 8 đơn mới nhất, còn lại gộp thành "…và X đơn khác"
    const MAX_ROWS = 8;
    const typeIcons = { aodai: 'fa-shirt', tui: 'fa-bag-shopping' };
    const typeNames = { aodai: 'Áo dài', tui: 'Túi' };
    const typeColors = { aodai: '#E83E8C', tui: '#F59E0B' };

    let totalValue = 0;
    const rows = cancelled.map((o, i) => {
        totalValue += (Number(o.price) || 0);
        if (i >= MAX_ROWS) return '';

        const colorDots = (o.colors || []).map(c => {
            const cls = COLOR_MAP[String(c).trim().toUpperCase()];
            return cls ? `<span class="w-3.5 h-3.5 rounded-full ring-2 ring-white shadow ${cls} flex-shrink-0"></span>` : '';
        }).join('');
        const dateText = formatDisplayDate(o.ngay_tao) || 'Không rõ ngày';

        return `
            <div class="py-2.5 flex justify-between items-center gap-3">
                <div class="truncate" style="min-width: 0;">
                    <div class="flex items-center gap-2">
                        <i class="fa-solid ${typeIcons[o.type] || 'fa-shirt'} text-xs" style="color: ${typeColors[o.type] || '#94A3B8'};"></i>
                        <span class="font-semibold text-slate-800 text-sm truncate">${escapeHtml(o.name || 'Không tên')}</span>
                    </div>
                    <p class="text-slate-400 truncate mt-0.5" style="font-size: 11px; color: #94A3B8;">${typeNames[o.type] || ''}${o.group ? ' · ' + escapeHtml(o.group) : ''} · ${escapeHtml(dateText)}</p>
                </div>
                <div class="flex items-center gap-1.5 flex-shrink-0">
                    ${colorDots}
                    <span class="font-sans text-sm font-semibold text-slate-500 tabular-nums">${formatMoney(Number(o.price) || 0)}</span>
                </div>
            </div>
        `;
    });

    const hidden = cancelled.length - Math.min(cancelled.length, MAX_ROWS);
    const moreRow = hidden > 0
        ? `<p class="text-slate-400 italic text-center" style="font-size: 11px; color: #94A3B8; padding-top: 8px;">…và ${hidden} đơn khác</p>`
        : '';

    container.innerHTML = rows.join('') + moreRow + `
        <div class="mt-1 border-t border-slate-200/70 flex justify-between items-center" style="padding-top: 10px;">
            <span class="text-sm text-slate-500"><i class="fa-solid fa-xmark text-rose-300 mr-2"></i>Tổng giá trị bị hủy</span>
            <span class="font-sans text-base font-bold text-rose-600 tabular-nums">${formatMoney(totalValue)}</span>
        </div>
    `;
}
