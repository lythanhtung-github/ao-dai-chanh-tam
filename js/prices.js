// --- PRICES LOGIC (Ao Dai) ---
function renderPrices() {
    const mobileContainer = document.getElementById('mobile-price-list');
    const desktopBody = document.getElementById('desktop-price-tbody');

    // Gom HTML vào mảng rồi gán 1 lần, dữ liệu luôn escape trước khi nhúng
    const mobileRows = [];
    const desktopRows = [];

    prices.forEach(p => {
        const startStr = p.startDate ? new Date(p.startDate).toLocaleDateString('vi-VN') : '...';
        const endStr = p.endDate ? new Date(p.endDate).toLocaleDateString('vi-VN') : '...';
        const escName = escapeHtml(p.name);
        const escGender = escapeHtml(p.gender);
        const escYear = escapeHtml(p.year || 'N/A');
        const toggleId = escapeHtml(p.id);

        mobileRows.push(`
            <article class="card p-4 hover:shadow-card-hover transition-shadow flex flex-col gap-3">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 mb-1">
                            <h4 class="font-semibold text-text-primary text-base truncate">${escName}</h4>
                            <span class="badge ${p.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'} text-xs">${p.isActive ? 'Hiển thị' : 'Ẩn'}</span>
                        </div>
                        <div class="text-sm text-text-secondary flex items-center gap-1.5">
                            <i class="fa-solid fa-venus-mars text-[10px] text-slate-400"></i>
                            <span>${escGender}</span>
                            <span class="text-slate-300">•</span>
                            <i class="fa-regular fa-calendar text-[10px]"></i>
                            <span>Năm ${escYear}</span>
                        </div>
                        <div class="text-xs text-slate-400 mt-1 flex items-center gap-1 tabular-nums">
                            <i class="fa-regular fa-calendar"></i>${startStr} - ${endStr}
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="font-bold text-text-primary tabular-nums mb-1">${formatMoney(p.price)}</div>
                        <label class="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" onchange="togglePriceStatus('${toggleId}')" class="sr-only peer" ${p.isActive ? 'checked' : ''}>
                            <div class="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-500"></div>
                        </label>
                    </div>
                </div>
            </article>
        `);

        desktopRows.push(`
            <tr class="hover:bg-slate-50/50 transition-colors">
                <td class="px-4 py-3.5">
                    <div class="font-medium text-text-primary">${escapeHtml(p.name)}</div>
                </td>
                <td class="px-4 py-3.5 text-center">
                    <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${p.gender === 'Nữ' ? 'bg-rose-50 text-rose-700' : p.gender === 'Nam' ? 'bg-teal-50 text-teal-700' : 'bg-slate-50 text-slate-600'}">
                        ${escapeHtml(p.gender)}
                    </span>
                </td>
                <td class="px-4 py-3.5 text-center text-sm text-text-secondary tabular-nums">${p.year || '-'}</td>
                <td class="px-4 py-3.5 text-center text-xs text-slate-500 tabular-nums">${startStr}</td>
                <td class="px-4 py-3.5 text-center text-xs text-slate-500 tabular-nums">${endStr}</td>
                <td class="px-4 py-3.5 text-right font-semibold text-text-primary tabular-nums pr-4">${formatMoney(p.price)}</td>
                <td class="px-4 py-3.5 text-center">
                    <label class="relative inline-flex items-center cursor-pointer flex justify-center">
                        <input type="checkbox" onchange="togglePriceStatus('${toggleId}')" class="sr-only peer" ${p.isActive ? 'checked' : ''}>
                        <div class="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-500"></div>
                    </label>
                </td>
            </tr>
        `);
    });

    mobileContainer.innerHTML = mobileRows.join('');
    desktopBody.innerHTML = desktopRows.join('');
}

function togglePriceStatus(id) {
    const idx = prices.findIndex(p => p.id === id);
    if (idx > -1) {
        prices[idx].isActive = !prices[idx].isActive;
        savePrices();
        showToast(`Đã ${prices[idx].isActive ? 'bật' : 'tắt'} hiển thị: ${prices[idx].name}`);
    }
}

function openPriceModal() {
    document.getElementById('price-form').reset();
    const modal = document.getElementById('price-modal');
    const content = document.getElementById('price-modal-content');
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        // Mobile: bottom sheet trượt từ dưới lên; Desktop: dialog scale ở giữa
        if (window.innerWidth >= 768) {
            content.classList.remove('scale-95');
        } else {
            content.classList.remove('translate-x-full');
        }
    }, 10);
}

function closePriceModal() {
    const modal = document.getElementById('price-modal');
    const content = document.getElementById('price-modal-content');
    modal.classList.add('opacity-0');
    if (window.innerWidth >= 768) {
        content.classList.add('scale-95');
    } else {
        content.classList.add('translate-x-full');
    }
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

function handlePriceSubmit(e) {
    e.preventDefault();
    const newPrice = {
        id: 'GAD-' + Date.now(),
        name: document.getElementById('p-name').value.trim(),
        gender: document.getElementById('p-gender').value,
        year: parseInt(document.getElementById('p-year').value) || new Date().getFullYear(),
        startDate: document.getElementById('p-start').value, // yyyy-mm-dd từ input date
        endDate: document.getElementById('p-end').value,
        price: parseInt(document.getElementById('p-price').value),
        isActive: document.getElementById('p-active').checked
    };
    prices.push(newPrice);
    savePrices();
    closePriceModal();
    // Gửi thêm dòng giá lên sheet GIA-AO-DAI trên Google Sheets
    syncPriceToGoogleSheets('ADD', newPrice);
    showToast('Đã thêm bảng giá mới! (Đang gửi lên Cloud...)');
}