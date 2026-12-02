// --- INIT ---
async function init() {
    // Overlay tải dữ liệu: tự tắt sau 15s để không kẹt giao diện nếu có lỗi bất ngờ
    const bootOverlay = document.getElementById('boot-overlay');
    const hideBootOverlay = () => {
        if (!bootOverlay || bootOverlay.dataset.hidden === '1') return;
        bootOverlay.dataset.hidden = '1';
        bootOverlay.classList.add('opacity-0', 'pointer-events-none');
        setTimeout(() => bootOverlay.remove(), 400);
    };
    setTimeout(hideBootOverlay, 15000);

    loadPrices();
    loadPendingSync();
    updateSyncBadge();

    // Phục hồi trạng thái thu gọn menu đã lưu từ lần trước
    try {
        restoreSidebarCollapseState();
    } catch (e) {
        console.warn('Không phục hồi được trạng thái thu gọn menu:', e);
    }

    try {
        await fetchGoogleSheetData();
    } finally {
        hideBootOverlay();
    }

    if (orders.length === 0) seedDemoData();

    populateOrderFilterYears(); // Populate filter after data is loaded

    // Bộ lọc mặc định khi mở app: năm 2026, đang thực hiện, mọi thanh toán, tất cả nhóm
    document.getElementById('year-filter').value = '2026';
    document.getElementById('status-filter').value = 'INCOMPLETE';
    document.getElementById('payment-filter').value = 'ALL';
    document.getElementById('group-filter').value = 'ALL';

    // Event Listeners for Filters
    const resetPageAndRender = () => { currentPage = 1; renderOrders(); };
    const debouncedSearch = debounce(resetPageAndRender, 250);
    document.getElementById('search-input').addEventListener('input', () => {
        updateSearchClearButton();
        debouncedSearch();
    });
    document.getElementById('year-filter').addEventListener('change', resetPageAndRender);
    document.getElementById('status-filter').addEventListener('change', resetPageAndRender);
    document.getElementById('payment-filter').addEventListener('change', resetPageAndRender);
    document.getElementById('group-filter').addEventListener('change', resetPageAndRender);

    // Event Listeners for Color Stats
    document.getElementById('color-stat-year').addEventListener('change', renderColorStats);
    document.getElementById('color-stat-month').addEventListener('change', renderColorStats);

    // Bộ lọc năm trên card Doanh thu theo năm
    document.getElementById('revenue-year-filter').addEventListener('change', renderYearlyStats);

    renderPriceSelect();

    // Initial view — render trước để màn hình đầu tiên luôn hiển thị,
    // kể cả nếu các thao tác phụ (mở menu...) gặp lỗi
    switchTab('dashboard');

    // Open default menus in desktop (bỏ qua nếu menu đang thu gọn,
    // tránh toggleSidebarMenu tự mở rộng xóa trạng thái đã lưu)
    if (window.innerWidth >= 768 && !isSidebarCollapsed()) {
        try {
            toggleSidebarMenu('menu-aodai', 'icon-aodai');
        } catch (e) {
            console.warn('Không mở được menu mặc định:', e);
        }
    }
}

// Esc đóng nhanh modal / sidebar (desktop & bàn phím)
window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const priceModal = document.getElementById('price-modal');
    const detailModal = document.getElementById('order-detail-modal');
    const sidebar = document.getElementById('sidebar');

    if (priceModal && !priceModal.classList.contains('hidden')) {
        closePriceModal();
    } else if (detailModal && !detailModal.classList.contains('hidden')) {
        closeOrderDetail();
    } else if (sidebar && !sidebar.classList.contains('-translate-x-full') && window.innerWidth < 768) {
        toggleSidebar();
    }
});

// Run Init
window.addEventListener('DOMContentLoaded', init);
