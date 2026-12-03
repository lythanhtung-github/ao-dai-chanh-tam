// --- ORDER DETAIL MODAL ---
let currentDetailOrderId = null;

function openOrderDetail(id) {
    currentDetailOrderId = id;
    renderOrderDetail();
    const modal = document.getElementById('order-detail-modal');
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
    }, 10);
    document.body.style.overflow = 'hidden';
}

function closeOrderDetail() {
    const modal = document.getElementById('order-detail-modal');
    modal.classList.add('opacity-0');
    setTimeout(() => {
        modal.classList.add('hidden');
        currentDetailOrderId = null;
        document.body.style.overflow = '';
    }, 300);
}

function renderOrderDetail() {
    const order = orders.find(o => o.id === currentDetailOrderId);
    if (!order) return;

    const body = document.getElementById('detail-body');
    const paid = getPaidAmount(order);
    const remaining = Math.max(0, order.price - paid);
    const style = STATUS_STYLES[order.status] || STATUS_STYLES['MỚI'];
    const escName = escapeHtml(order.name);
    const escGroup = escapeHtml(order.group);
    const escStatus = escapeHtml(order.status);

    let progressHtml = '';
    let colorPillsHtml = '';

    if (order.type === 'aodai') {
        // Chip màu gọn đặt trên header tiến độ: chạm để thêm/bớt màu, tổng tiền tự cập nhật
        const selectedColors = order.colors || [];
        const allColors = [...Object.keys(COLOR_MAP)];
        selectedColors.forEach(c => {
            if (!allColors.includes(c)) allColors.push(c); // màu cũ không có trong bảng màu vẫn hiển thị
        });
        colorPillsHtml = allColors.map(c => {
            const sel = selectedColors.includes(c);
            const colorBg = COLOR_MAP[c] || 'bg-slate-300';
            const label = c.charAt(0) + c.slice(1).toLowerCase();
            return `<button type="button" onclick="toggleDetailColor('${order.id}', '${c}')" aria-pressed="${sel}" title="Mỗi màu = 1 áo — chạm để thêm/bớt màu" class="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full text-[12.5px] font-semibold transition-all cursor-pointer" style="border: 1.5px solid ${sel ? '#00B5B8' : '#E2E8F0'}; background: ${sel ? '#F0FDFA' : '#FFFFFF'}; color: ${sel ? '#0D9488' : '#94A3B8'};"><span class="w-3 h-3 rounded-full ${colorBg}"></span>${label}<i class="fa-solid ${sel ? 'fa-check' : 'fa-plus'} text-[9px]"></i></button>`;
        }).join('');

        order.colors.forEach(c => {
            const det = order.chi_tiet_mau[c];
            const colorBg = COLOR_MAP[c] || 'bg-slate-300';
            progressHtml += `
                <div class="border border-slate-200 rounded-lg overflow-hidden mb-2.5 bg-white transition-all" style="border: 1px solid #E2E8F0; border-radius: 10px;">
                    <!-- Tầng 1: Header màu áo -->
                    <div class="flex items-center gap-2.5 px-3 py-2.5 border-b border-slate-100" style="border-bottom: 1px solid #F1F5F9;">
                        <span class="w-4 h-4 rounded-full flex-shrink-0 ring-2 ring-white shadow ${colorBg}"></span>
                        <span class="font-semibold text-slate-800 text-[15px]">Màu ${c}</span>
                    </div>

                    <!-- Tầng 2: 3 trạng thái ngang - cuộn ngang trên mobile -->
                    <div class="flex flex-nowrap gap-2.5 p-3 overflow-x-auto" style="gap: 10px; -webkit-overflow-scrolling: touch;">
                    <!-- Nhận từ thợ: checkbox dùng nhan_tho, input ngày dùng ngay_nhan_tho -->
                    <div class="flex flex-col justify-between gap-2 p-2.5 rounded-lg transition-all flex-shrink-0" style="background: ${det.nhan_tho ? '#F0FDFA' : '#F8FAFC'}; border: 1px solid ${det.nhan_tho ? '#00B5B8' : '#E2E8F0'}; border-radius: 8px; min-width: 130px;">
                        <label class="flex items-center gap-2 cursor-pointer" style="font-size: 13.5px; font-weight: 500;">
                            <input type="checkbox" onchange="toggleColorState('${order.id}', '${c}', 'ngay_nhan_tho', this.checked ? '${det.ngay_nhan_tho || getTodayFormatted()}' : '')" ${det.nhan_tho ? 'checked' : ''} class="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-600 accent-sky-600">
                            <span class="${det.nhan_tho ? 'text-slate-800' : 'text-slate-600'}">Nhận từ thợ</span>
                        </label>
                        <div class="relative">
                            <input type="date" onchange="updateColorDate('${order.id}', '${c}', 'ngay_nhan_tho', this.value)" value="${toInputDate(det.ngay_nhan_tho || '')}" ${det.ngay_nhan_tho ? '' : 'disabled'} title="${det.ngay_nhan_tho || 'Chưa cập nhật'}" class="w-full h-[32px] px-2.5 py-1 rounded-md text-sm transition-all focus:outline-none focus:ring-1 focus:ring-sky-500" style="border: 1px solid ${det.nhan_tho ? '#00B5B8' : '#CBD5E1'}; border-radius: 6px; font-size: 13px; background: ${det.nhan_tho ? '#FFFFFF' : '#F1F5F9'}; color: ${det.nhan_tho ? '#334155' : '#94A3B8'}; cursor: ${det.nhan_tho ? 'pointer' : 'not-allowed'};">
                        </div>
                    </div>

                    <!-- Giao khách: checkbox dùng giao_khach, input ngày dùng ngay_giao -->
                    <div class="flex flex-col justify-between gap-2 p-2.5 rounded-lg transition-all flex-shrink-0" style="background: ${det.giao_khach ? '#F0FDFA' : '#F8FAFC'}; border: 1px solid ${det.giao_khach ? '#00B5B8' : '#E2E8F0'}; border-radius: 8px; min-width: 130px;">
                        <label class="flex items-center gap-2 cursor-pointer" style="font-size: 13.5px; font-weight: 500;">
                            <input type="checkbox" onchange="toggleColorState('${order.id}', '${c}', 'ngay_giao', this.checked ? '${det.ngay_giao || getTodayFormatted()}' : '')" ${det.giao_khach ? 'checked' : ''} class="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-600 accent-emerald-600">
                            <span class="${det.giao_khach ? 'text-slate-800' : 'text-slate-600'}">Giao khách</span>
                        </label>
                        <div class="relative">
                            <input type="date" onchange="updateColorDate('${order.id}', '${c}', 'ngay_giao', this.value)" value="${toInputDate(det.ngay_giao || '')}" ${det.ngay_giao ? '' : 'disabled'} title="${det.ngay_giao || 'Chưa cập nhật'}" class="w-full h-[32px] px-2.5 py-1 rounded-md text-sm transition-all focus:outline-none focus:ring-1 focus:ring-emerald-500" style="border: 1px solid ${det.giao_khach ? '#00B5B8' : '#CBD5E1'}; border-radius: 6px; font-size: 13px; background: ${det.giao_khach ? '#FFFFFF' : '#F1F5F9'}; color: ${det.giao_khach ? '#334155' : '#94A3B8'}; cursor: ${det.giao_khach ? 'pointer' : 'not-allowed'};">
                        </div>
                    </div>

                        <!-- Gửi tiền thợ: checkbox dùng gui_tien_tho, input ngày dùng ngay_gui_tien -->
                        <div class="flex flex-col justify-between gap-2 p-2.5 rounded-lg transition-all flex-shrink-0" style="background: ${det.gui_tien_tho ? '#F0FDFA' : '#F8FAFC'}; border: 1px solid ${det.gui_tien_tho ? '#00B5B8' : '#E2E8F0'}; border-radius: 8px; min-width: 130px;">
                            <label class="flex items-center gap-2 cursor-pointer" style="font-size: 13.5px; font-weight: 500;">
                                <input type="checkbox" onchange="toggleColorState('${order.id}', '${c}', 'ngay_gui_tien', this.checked ? '${det.ngay_gui_tien || getTodayFormatted()}' : '')" ${det.gui_tien_tho ? 'checked' : ''} class="w-4 h-4 text-purple-500 rounded border-slate-300 focus:ring-purple-500 accent-purple-500">
                                <span class="${det.gui_tien_tho ? 'text-slate-800' : 'text-slate-600'}">Gửi tiền thợ</span>
                            </label>
                            <div class="relative">
                                <input type="date" onchange="updateColorDate('${order.id}', '${c}', 'ngay_gui_tien', this.value)" value="${toInputDate(det.ngay_gui_tien || '')}" ${det.ngay_gui_tien ? '' : 'disabled'} title="${det.ngay_gui_tien || 'Chưa cập nhật'}" class="w-full h-[32px] px-2.5 py-1 rounded-md text-sm transition-all focus:outline-none focus:ring-1 focus:ring-purple-500" style="border: 1px solid ${det.gui_tien_tho ? '#00B5B8' : '#CBD5E1'}; border-radius: 6px; font-size: 13px; background: ${det.gui_tien_tho ? '#FFFFFF' : '#F1F5F9'}; color: ${det.gui_tien_tho ? '#334155' : '#94A3B8'}; cursor: ${det.gui_tien_tho ? 'pointer' : 'not-allowed'};">
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
    } else {
        // Bags Progress
        progressHtml = `
            <div class="border border-slate-200/70 rounded-lg p-3 mb-2.5 flex flex-col md:flex-row justify-between md:items-center bg-white/60 gap-4">
                <div>
                    <div class="text-sm text-slate-500 font-medium mb-0.5">Số lượng túi đã giao</div>
                    <div class="text-2xl text-slate-900 tabular-nums">${order.delivered_quantity || 0} <span class="text-base text-slate-400 font-sans font-medium">/ ${order.quantity} túi</span></div>
                </div>
                <div class="flex items-center gap-2">
                    <button onclick="updateBagDelivery('${order.id}', -1)" aria-label="Giảm số túi đã giao" class="w-11 h-11 rounded-lg bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center text-slate-600 font-semibold transition-colors"><i class="fa-solid fa-minus text-sm"></i></button>
                    <button onclick="updateBagDelivery('${order.id}', 1)" aria-label="Tăng số túi đã giao" class="w-11 h-11 rounded-lg bg-amber-100 hover:bg-amber-200 active:bg-amber-300 flex items-center justify-center text-amber-800 font-semibold transition-colors"><i class="fa-solid fa-plus text-sm"></i></button>
                    <button onclick="updateBagDelivery('${order.id}', 'ALL')" class="ml-2 px-4 min-h-[44px] bg-emerald-50 text-emerald-700 font-semibold text-sm rounded-lg hover:bg-emerald-100 active:bg-emerald-200 transition-colors border border-emerald-200/80">Giao hết</button>
                </div>
            </div>
        `;
    }

    let historyHtml = '';
    if (order.lich_su_thanh_toan && order.lich_su_thanh_toan.length > 0) {
        historyHtml = `<div>`;
        order.lich_su_thanh_toan.forEach((p, idx) => {
            const methodBadge = p.phuong_thuc === 'Chuyển khoản'
                ? `<span class="ml-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80">Chuyển khoản</span>`
                : `<span class="ml-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-orange-50 text-orange-700 border border-orange-200/80">Tiền mặt</span>`;

            historyHtml += `
                <div class="flex justify-between items-center text-sm py-2.5 border-b border-dashed border-slate-300/60">
                    <div class="text-slate-500 font-medium flex items-center flex-wrap gap-1">
                        <i class="fa-regular fa-clock mr-1 text-slate-300"></i>
                        <div class="relative">
                                    <input type="text" onchange="updatePaymentDate('${order.id}', ${idx}, this.value)" value="${escapeHtml(formatDisplayDate(p.ngay))}" placeholder="dd/mm/yyyy" title="Chỉnh sửa ngày nộp tiền" class="text-xs font-medium px-2 py-1 pr-8 border border-slate-300/80 rounded-md focus:outline-none focus:border-sky-500 text-slate-700 bg-white cursor-pointer tabular-nums" inputmode="numeric" maxlength="10">
                                    <button type="button" onclick="openDatePicker(this)" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600" aria-label="Chọn ngày"><i class="fa-solid fa-calendar-days text-xs"></i></button>
                                    <input type="date" class="absolute inset-0 opacity-0 pointer-events-none" onchange="this.previousElementSibling.value = formatDisplayDate(this.value); updatePaymentDate('${order.id}', ${idx}, formatDisplayDate(this.value)); this.classList.add('pointer-events-none');">
                                </div>
                        ${p.phuong_thuc ? methodBadge : ''}
                    </div>
                    <div class="font-semibold text-slate-800 whitespace-nowrap tabular-nums">${formatMoney(p.so_tien)}</div>
                </div>
            `;
        });
        historyHtml += `</div>`;
    } else {
        historyHtml = `<p class="text-sm text-slate-400 mt-2 italic">Chưa có lịch sử giao dịch.</p>`;
    }

    body.innerHTML = `
        <div class="mb-5">
            <div class="flex items-center gap-2">
                <div id="detail-name-wrap" class="min-w-0 flex-1">
                    <h4 class="text-[20px] leading-tight text-slate-900">${escName}</h4>
                </div>
                <button onclick="startEditOrderName('${order.id}')" title="Đổi tên khách" aria-label="Đổi tên khách" class="p-2 rounded-md text-slate-400 hover:text-sky-600 hover:bg-sky-50 active:bg-sky-100 transition-colors flex-shrink-0">
                    <i class="fa-solid fa-pen text-xs"></i>
                </button>
            </div>
            <div class="flex items-center flex-wrap gap-x-2 gap-y-1 mt-1.5">
                <p class="text-sm text-slate-500 font-medium">${order.gender ? escapeHtml(order.gender) + ' • ' : ''}${escGroup}</p>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${style.bg} ${style.text}">${escStatus}</span>
            </div>
        </div>

        <!-- Tiến độ (chip màu nằm ngay trên header) -->
        <div class="mb-5">
            <h5 class="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-2.5 pb-2 border-b-2 border-slate-900/60 flex items-center justify-between flex-wrap gap-2">
                <span class="flex-shrink-0"><i class="fa-solid ${order.type === 'aodai' ? 'fa-shirt' : 'fa-bag-shopping'} mr-1.5"></i>${order.type === 'aodai' ? 'Tiến độ áo' : 'Tiến độ túi'}</span>
                ${colorPillsHtml ? `<span class="flex items-center gap-1.5 flex-wrap normal-case tracking-normal">${colorPillsHtml}</span>` : ''}
            </h5>
            ${progressHtml}
        </div>

        <!-- Thanh toán -->
        <div class="mb-5">
            <h5 class="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-2.5 pb-2 border-b-2 border-slate-900/60"><i class="fa-solid fa-wallet mr-1.5"></i>Thanh toán của khách</h5>

            <div class="flex justify-between items-center py-3 border-b border-slate-300/60 mb-3">
                <div>
                    <div class="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-0.5">Còn lại cần thu</div>
                    <div class="text-[22px] leading-tight ${remaining > 0 ? 'text-rose-600' : 'text-emerald-600'} tabular-nums">${formatMoney(remaining)}</div>
                </div>
                <div class="text-right">
                    <div class="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-0.5">Tổng đơn</div>
                    <div class="text-lg text-slate-800 tabular-nums">${formatMoney(order.price)}</div>
                </div>
            </div>

            ${remaining > 0 ? `
                <div class="space-y-2.5 mb-3">
                    <!-- Hàng 1: Số tiền nộp -->
                    <input type="number" id="detail-pay-amount" inputmode="numeric" placeholder="Nhập số tiền nộp..." aria-label="Số tiền nộp" class="w-full px-4 py-2.5 min-h-[44px] bg-white border border-slate-300/70 rounded-lg text-base md:text-sm focus:outline-none focus:border-sky-500">
                    
                    <!-- Hàng 2: Ngày nộp + Hình thức (compact) -->
                    <div class="flex flex-col sm:flex-row gap-2">
                        <div class="relative flex-1 min-w-[120px]">
                            <input type="text" id="detail-pay-date" value="${formatDisplayDate(getTodayFormatted())}" placeholder="dd/mm/yyyy" title="Ngày nộp tiền" aria-label="Ngày nộp tiền" class="w-full px-3 py-2 min-h-[40px] pr-9 bg-white border border-slate-300/70 rounded-lg text-sm focus:outline-none focus:border-sky-500 text-slate-700 cursor-pointer" inputmode="numeric" maxlength="10">
                            <button type="button" onclick="openDatePicker(this)" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600" aria-label="Chọn ngày"><i class="fa-solid fa-calendar-days text-xs"></i></button>
                            <input type="date" class="absolute inset-0 opacity-0 pointer-events-none" onchange="document.getElementById('detail-pay-date').value = formatDisplayDate(this.value); this.classList.add('pointer-events-none');">
                        </div>
                        <div class="relative flex-1 sm:w-auto min-w-[130px]">
                            <select id="detail-pay-method" aria-label="Hình thức thanh toán" class="w-full pl-3 pr-9 py-2 min-h-[40px] bg-white border border-slate-300/70 rounded-lg text-sm focus:outline-none focus:border-sky-500 appearance-none cursor-pointer text-slate-700">
                                <option value="Chuyển khoản" selected>Chuyển khoản</option>
                                <option value="Tiền mặt">Tiền mặt</option>
                            </select>
                            <svg xmlns="http://www.w3.org/2000/svg" class="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4-4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" /></svg>
                        </div>
                    </div>

                    <!-- Hàng 3: Nút Nộp tiền (full width mobile, auto desktop) -->
                    <button onclick="addPaymentInstallment('${order.id}')" class="w-full sm:w-auto px-5 py-3 min-h-[48px] ${order.type === 'tui' ? 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800' : 'bg-sky-600 hover:bg-sky-700 active:bg-sky-800'} text-white font-semibold rounded-lg text-sm whitespace-nowrap transition-colors">Nộp tiền</button>
                </div>
            ` : `
                <div class="mb-3 text-sm font-semibold text-emerald-700 bg-emerald-50/70 p-2.5 rounded-lg flex items-center gap-2 border border-emerald-200/60">
                    <i class="fa-solid fa-check"></i> Đã thanh toán đủ toàn bộ đơn hàng
                </div>
            `}

            <div>
                <div class="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-2">Lịch sử thu tiền</div>
                ${historyHtml}
            </div>
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; padding: 16px 24px; background: #F8FAFC; border-top: 1px solid #E2E8F0; border-radius: 0 0 12px 12px;">
            ${order.status !== 'HỦY' ? `
                <button onclick="cancelOrder('${order.id}')" title="Hủy bỏ đơn hàng" style="background: transparent; border: none; color: #E11D48; font-size: 13.5px; font-weight: 500; padding: 8px 12px; border-radius: 8px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; transition: all 0.2s ease;" onmouseover="this.style.background='#FFF1F2'; this.style.color='#BE123C';" onmouseout="this.style.background='transparent'; this.style.color='#E11D48';">
                    <i class="fa-solid fa-ban" style="font-size: 13px;"></i> Hủy bỏ đơn hàng
                </button>
            ` : `
                <button onclick="restoreOrder('${order.id}')" title="Phục hồi đơn hàng" style="background: transparent; border: none; color: #059669; font-size: 13.5px; font-weight: 500; padding: 8px 12px; border-radius: 8px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; transition: all 0.2s ease;" onmouseover="this.style.background='#ECFDF5'; this.style.color='#047857';" onmouseout="this.style.background='transparent'; this.style.color='#059669';">
                    <i class="fa-solid fa-rotate-left" style="font-size: 13px;"></i> Phục hồi đơn hàng
                </button>
            `}
            <button onclick="syncCurrentOrderDetail()" style="background: #00B5B8; color: #FFFFFF; border: none; height: 40px; padding: 0 24px; min-width: 130px; border-radius: 8px; font-size: 14px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; box-shadow: 0 2px 4px rgba(0, 181, 184, 0.25); transition: all 0.2s ease;" onmouseover="this.style.background='#009DA0'; this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 8px rgba(0, 181, 184, 0.3)';" onmouseout="this.style.background='#00B5B8'; this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px rgba(0, 181, 184, 0.25)';">
                <i class="fa-solid fa-floppy-disk" style="font-size: 14px;"></i> LƯU
            </button>
        </div>
    `;
}

function syncCurrentOrderDetail() {
    const order = orders.find(o => o.id === currentDetailOrderId);
    if (order) {
        // Gửi đồng bộ chạy nền (no-cors) rồi đóng modal ngay; lỗi mạng thì đơn vẫn ở hàng chờ để thử lại
        showToast('Đã lưu — đang đồng bộ lên Cloud...', 'info');
        syncToGoogleSheets('UPDATE', order);
        closeOrderDetail();
    }
}

function toggleColorState(orderId, color, field, value) {
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
        const today = getTodayFormatted();
        // field là 'ngay_nhan_tho' / 'ngay_giao' / 'ngay_gui_tien', value là ngày (dd/mm/yyyy) khi check, rỗng khi uncheck
        // Đồng bộ boolean flag tương ứng: có ngày = true, không ngày = false
        if (field === 'ngay_nhan_tho') {
            orders[idx].chi_tiet_mau[color].ngay_nhan_tho = value || null;
            orders[idx].chi_tiet_mau[color].nhan_tho = !!value;
        } else if (field === 'ngay_giao') {
            orders[idx].chi_tiet_mau[color].ngay_giao = value || null;
            orders[idx].chi_tiet_mau[color].giao_khach = !!value;
        } else if (field === 'ngay_gui_tien') {
            orders[idx].chi_tiet_mau[color].ngay_gui_tien = value || null;
            orders[idx].chi_tiet_mau[color].gui_tien_tho = !!value;
        }
        
        evaluateOrderStatus(orders[idx]);
        saveData();
        markPendingSync(orders[idx].id);
        renderOrderDetail();
        renderOrders();
    }
}

function updateColorDate(orderId, color, field, value) {
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
        orders[idx].chi_tiet_mau[color][field] = parseToDDMMYYYY(value);
        saveData();
        markPendingSync(orders[idx].id);
        renderOrderDetail();
    }
}

// Thêm/bớt màu áo ngay trong màn hình chi tiết; tổng tiền = đơn giá hiện tại × số màu mới
function toggleDetailColor(orderId, color) {
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx === -1) return;
    const order = orders[idx];
    const oldColors = order.colors || [];
    if (oldColors.length === 0) return;
    const oldCount = oldColors.length;
    const isRemove = oldColors.includes(color);

    if (isRemove) {
        if (oldCount === 1) {
            showToast('Đơn hàng phải có ít nhất 1 màu áo.', 'error');
            return;
        }
        if (colorHasProgress(order.chi_tiet_mau && order.chi_tiet_mau[color])) {
            if (!confirm(`Màu ${color} đã có tiến độ (nhận thợ/giao khách/gửi tiền) và sẽ bị XÓA nếu tiếp tục. Tiếp tục?`)) return;
        }
    }

    // Đơn giá 1 áo = tổng tiền hiện tại / số màu hiện có (tính trước khi thay đổi)
    const unitPrice = Math.round(order.price / oldCount);

    if (isRemove) {
        order.colors = oldColors.filter(c => c !== color);
        if (order.chi_tiet_mau) delete order.chi_tiet_mau[color];
    } else {
        order.colors = [...oldColors, color];
        order.chi_tiet_mau = order.chi_tiet_mau || {};
        order.chi_tiet_mau[color] = createEmptyColorDetail();
    }
    order.price = unitPrice * order.colors.length;

    evaluateOrderStatus(order);
    saveData();
    markPendingSync(order.id);
    renderOrderDetail();
    renderOrders();
    showToast(isRemove
        ? `Đã xóa màu ${color} — Tổng tiền mới: ${formatMoney(order.price)} (Chưa đồng bộ)`
        : `Đã thêm màu ${color} — Tổng tiền mới: ${formatMoney(order.price)} (Chưa đồng bộ)`, 'info');
}

// Sửa tên khách ngay trong màn hình chi tiết (bấm icon bút beside tên)
function startEditOrderName(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const wrap = document.getElementById('detail-name-wrap');
    if (!wrap) return;

    wrap.innerHTML = `
        <input id="detail-name-input" type="text" value="${escapeHtml(order.name)}" maxlength="120" aria-label="Tên khách hàng"
            class="w-full px-3 py-1.5 bg-white border border-sky-400 rounded-lg text-[20px] leading-tight text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500">
    `;
    const input = document.getElementById('detail-name-input');
    input.focus();
    input.select();

    // Enter/blur -> lưu; Escape -> hủy; chặn lưu 2 lần (blur sau Enter)
    const commitOnce = () => {
        if (input.dataset.done) return;
        input.dataset.done = '1';
        commitOrderName(orderId, input.value);
    };
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            commitOnce();
        } else if (e.key === 'Escape') {
            e.stopPropagation(); // Esc chỉ hủy sửa tên, không đóng modal chi tiết
            input.dataset.done = '1'; // bỏ qua blur sau khi hủy
            renderOrderDetail();
        }
    });
    input.addEventListener('blur', commitOnce);
}

function commitOrderName(orderId, rawValue) {
    const order = orders.find(o => o.id === orderId);
    const newName = (rawValue || '').trim();
    if (!order || !newName || newName === order.name) {
        renderOrderDetail(); // rỗng hoặc không đổi -> trả về tên cũ
        return;
    }
    order.name = newName;
    saveData();
    markPendingSync(order.id);
    renderOrderDetail();
    renderOrders();
    showToast(`Đã đổi tên khách thành "${newName}" (Chưa đồng bộ)`, 'info');
}

function updateBagDelivery(orderId, action) {
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
        let order = orders[idx];
        if (action === 'ALL') {
            order.delivered_quantity = order.quantity;
        } else {
            let newQty = (order.delivered_quantity || 0) + action;
            if (newQty < 0) newQty = 0;
            if (newQty > order.quantity) newQty = order.quantity;
            order.delivered_quantity = newQty;
        }
        
        evaluateOrderStatus(order);
        saveData();
        markPendingSync(order.id);
        renderOrderDetail();
        renderOrders();
    }
}

function addPaymentInstallment(orderId) {
    const input = document.getElementById('detail-pay-amount');
    const methodSelect = document.getElementById('detail-pay-method');
    const dateInput = document.getElementById('detail-pay-date');
    let amt = parseInt(input.value);
    const method = methodSelect ? methodSelect.value : 'Chuyển khoản';
    const ngay = (dateInput && dateInput.value) ? parseToDDMMYYYY(dateInput.value) : getTodayFormatted();

    if (!amt || amt <= 0) return;

    const idx = orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
        const order = orders[idx];
        const paid = getPaidAmount(order);
        const remaining = order.price - paid;

        if (amt > remaining) amt = remaining;

        order.lich_su_thanh_toan.push({ ngay: ngay, so_tien: amt, phuong_thuc: method });

        evaluateOrderStatus(order);
        saveData();
        markPendingSync(order.id);
        renderOrderDetail();
        renderOrders();
        showToast(`Đã ghi nhận ${formatMoney(amt)} ngày ${ngay} (Chưa đồng bộ)`);
    }
}

function updatePaymentDate(orderId, index, value) {
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx === -1) return;
    const installment = (orders[idx].lich_su_thanh_toan || [])[index];
    if (!installment) return;
    if (!value) {
        renderOrderDetail(); // bỏ trống -> trả về giá trị cũ
        return;
    }
    installment.ngay = parseToDDMMYYYY(value);
    saveData();
    markPendingSync(orderId);
    renderOrderDetail();
    renderOrders();
    showToast(`Đã cập nhật ngày nộp tiền: ${installment.ngay} (Chưa đồng bộ)`, 'info');
}

function evaluateOrderStatus(order) {
    if (order.status === 'HỦY') return;

    const paid = getPaidAmount(order);
    const isFullyPaid = paid >= order.price;
    
    if (order.type === 'aodai') {
        const totalColors = order.colors.length;
        const delivered = order.colors.filter(c => order.chi_tiet_mau[c]?.ngay_giao).length;
        const receivedFromTailor = order.colors.filter(c => order.chi_tiet_mau[c]?.ngay_nhan_tho).length;
        const sentMoneyToTailor = order.colors.filter(c => order.chi_tiet_mau[c]?.ngay_gui_tien).length;

        // HOÀN TẤT: TẤT CẢ màu đã nhận từ thợ, giao khách, gửi tiền thợ VÀ đã thu đủ tiền
        // Dùng ngày làm khóa: có ngày = đã hoàn thành trạng thái đó
        const allColorsComplete = delivered === totalColors 
            && receivedFromTailor === totalColors 
            && sentMoneyToTailor === totalColors 
            && isFullyPaid;

        if (allColorsComplete) {
            order.status = 'HOÀN TẤT';
        } else if (paid > 0 || receivedFromTailor > 0 || delivered > 0 || sentMoneyToTailor > 0) {
            order.status = 'ĐANG XỬ LÝ';
        } else {
            order.status = 'MỚI';
        }
    } else {
        const delivered = order.delivered_quantity || 0;
        
        // Túi: đã giao đủ số lượng VÀ đã thu đủ tiền
        if (delivered >= order.quantity && isFullyPaid) {
            order.status = 'HOÀN TẤT';
        } else if (paid > 0 || delivered > 0) {
            order.status = 'ĐANG XỬ LÝ';
        } else {
            order.status = 'MỚI';
        }
    }
}

function cancelOrder(id) {
    if (!confirm('Bạn chắc chắn muốn HỦY đơn hàng này? (nhấn nút LƯU để đồng bộ lên Cloud)')) return;
    const idx = orders.findIndex(o => o.id === id);
    if (idx > -1) {
        orders[idx].status = 'HỦY';
        saveData();
        markPendingSync(orders[idx].id);
        renderOrderDetail();
        renderOrders();
        showToast('Đã hủy đơn hàng (Chưa đồng bộ)', 'info');
    }
}

function restoreOrder(id) {
    const idx = orders.findIndex(o => o.id === id);
    if (idx > -1) {
        evaluateOrderStatus(orders[idx]);
        saveData();
        markPendingSync(orders[idx].id);
        renderOrderDetail();
        renderOrders();
        showToast('Đã phục hồi đơn hàng (Chưa đồng bộ)', 'info');
    }
}

