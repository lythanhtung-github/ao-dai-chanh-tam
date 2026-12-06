// --- NAVIGATION & SIDEBAR LOGIC ---

// --- THU GỌN / MỞ RỘNG MENU (desktop) ---
// Lưu nhớ trạng thái: 1 = đang thu gọn (rail icon), 0 = đang mở đầy đủ
const SIDEBAR_COLLAPSE_KEY = 'chanhtam_sidebar_collapsed_v1';

function isSidebarCollapsed() {
  const sidebar = document.getElementById('sidebar');
  return !!(sidebar && sidebar.classList.contains('sidebar-collapsed'));
}

function applySidebarCollapsed(collapsed) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  sidebar.classList.toggle('sidebar-collapsed', collapsed);

  // Đổi icon nút: outdent = đang mở (bấm để thu), indent = đang thu (bấm để mở)
  const btnIcon = document.getElementById('icon-sidebar-collapse');
  if (btnIcon) {
    btnIcon.classList.toggle('fa-outdent', !collapsed);
    btnIcon.classList.toggle('fa-indent', collapsed);
  }
  const btn = document.getElementById('btn-sidebar-collapse');
  if (btn) btn.setAttribute('aria-label', collapsed ? 'Mở rộng menu' : 'Thu gọn menu');

  try {
    localStorage.setItem(SIDEBAR_COLLAPSE_KEY, collapsed ? '1' : '0');
  } catch (e) {
    /* bỏ qua */
  }
}

function toggleSidebarCollapse() {
  applySidebarCollapsed(!isSidebarCollapsed());
}

function restoreSidebarCollapseState() {
  let saved = '0';
  try {
    saved = localStorage.getItem(SIDEBAR_COLLAPSE_KEY) || '0';
  } catch (e) {
    /* bỏ qua */
  }
  applySidebarCollapsed(saved === '1');
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  if (sidebar.classList.contains('-translate-x-full')) {
    sidebar.classList.remove('-translate-x-full');
    overlay.classList.remove('hidden');
    setTimeout(() => overlay.classList.remove('opacity-0'), 10);
    document.body.style.overflow = 'hidden';
  } else {
    sidebar.classList.add('-translate-x-full');
    overlay.classList.add('opacity-0');
    setTimeout(() => overlay.classList.add('hidden'), 300);
    document.body.style.overflow = '';
  }
}

function toggleSidebarMenu(menuId, iconId) {
  const menu = document.getElementById(menuId);
  const icon = document.getElementById(iconId);
  const btn = icon ? icon.closest('button') : null;

  if (!menu || !icon) return;

  // Đang thu gọn: bấm nhóm menu sẽ mở rộng sidebar trước (submenu đang ẩn bằng CSS),
  // nếu nhóm đó đã mở sẵn thì chỉ cần mở rộng là xong
  if (isSidebarCollapsed()) {
    applySidebarCollapsed(false);
    if (menu.classList.contains('menu-open')) return;
  }

  const isOpen = menu.classList.contains('menu-open');

  // Get the inner content to calculate height
  const content = menu.querySelector('div');
  const contentHeight = content ? content.scrollHeight : 0;

  if (!isOpen) {
    // Opening: remove hidden, force reflow, then set max-height
    menu.classList.remove('hidden');

    // Force reflow to enable transition
    menu.offsetHeight;

    menu.classList.add('menu-open');
    menu.style.maxHeight = contentHeight + 'px';
    icon.classList.add('rotate-90');
  } else {
    // Closing: animate max-height to 0, then add hidden
    menu.style.maxHeight = '0px';
    menu.classList.remove('menu-open');
    icon.classList.remove('rotate-90');

    // Wait for transition to complete before hiding
    setTimeout(() => {
      if (!menu.classList.contains('menu-open')) {
        menu.classList.add('hidden');
      }
    }, 300);
  }

  if (btn) btn.setAttribute('aria-expanded', String(!isOpen));
}

function switchTab(tabId) {
  currentTab = tabId;

  // Hide all views
  VIEW_IDS.forEach(id => {
    const view = document.getElementById(`view-${id}`);
    if (view) {
      view.classList.add('hidden');
      view.classList.remove('block');
    }
  });

  // Map tabId to View ID and Titles
  let targetView = tabId;
  let pageTitle = '';

  if (tabId.startsWith('orders-')) {
    targetView = 'orders';
    currentListType = tabId.split('-')[1]; // 'aodai' or 'tui'
    pageTitle = currentListType === 'aodai' ? 'Đơn Áo Dài' : 'Đơn Túi';
    currentPage = 1;
  } else if (tabId.startsWith('form-')) {
    targetView = 'form';
    const formType = tabId.split('-')[1];
    switchFormType(formType);
    pageTitle = formType === 'aodai' ? 'Thêm đơn Áo dài' : 'Thêm đơn Túi';
  } else if (tabId === 'dashboard') {
    pageTitle = 'Tổng quan';
  } else if (tabId === 'prices') {
    pageTitle = 'Bảng giá';
  }

  // Show target
  const targetViewEl = document.getElementById(`view-${targetView}`);
  if (targetViewEl) {
    targetViewEl.classList.remove('hidden');
    targetViewEl.classList.add('block');
  }

  // Update page title
  document.getElementById('page-title').innerText = pageTitle;

  // Reset scroll
  document.getElementById('page-content').scrollTop = 0;

  // Update Nav Styles
  updateNavStyles(tabId);

  // Execute specific logic
  // Lưu ý: phân trang, thanh tổng kết, empty-state đều nằm BÊN TRONG #view-orders
  // => tự động ẩn/hiện cùng view, không cần toggle thủ công ở đây.
  if (tabId === 'dashboard') {
    window.loadDashboard?.().then(() => {
      console.log('[Dashboard] Module loaded, orders:', orders?.length || 0);
      if (typeof renderDashboard === 'function') {
        try {
          renderDashboard();
        } catch (e) {
          console.error('[Dashboard] renderDashboard error:', e);
        }
      } else {
        console.warn('[Dashboard] renderDashboard not defined');
      }
      // Gán event listeners sau khi dashboard đã load (tránh undefined do lazy load)
      const yearEl = document.getElementById('color-stat-year');
      const monthEl = document.getElementById('color-stat-month');
      const revenueYearEl = document.getElementById('revenue-year-filter');
      if (yearEl && typeof renderColorStats === 'function') {
        yearEl.onchange = renderColorStats;
        monthEl.onchange = renderColorStats;
      }
      if (revenueYearEl && typeof renderYearlyStats === 'function') {
        revenueYearEl.onchange = renderYearlyStats;
      }
    });
  }
  if (tabId.startsWith('orders-')) renderOrders();
  if (tabId === 'prices') renderPrices();
  if (tabId.startsWith('form-') && !document.getElementById('f-id').value) {
    resetFormFieldsOnly(); // Reset data but keep the configured type
  }

  // Close sidebar on mobile after clicking
  if (
    window.innerWidth < 1024 &&
    !document.getElementById('sidebar').classList.contains('-translate-x-full')
  ) {
    toggleSidebar();
  }
}

function updateNavStyles(activeTab) {
  // Clear ALL active states from menu items AND submenu items
  const allNavs = document.querySelectorAll('.sidebar-item, .submenu-item');
  allNavs.forEach(btn => {
    btn.classList.remove('active', 'bg-sidebar-active', 'text-white', 'bg-white/5');
    btn.classList.add('text-[var(--text-sidebar)]');
  });

  // Also clear submenu items that might have active styles
  document.querySelectorAll('.submenu-item').forEach(item => {
    item.classList.remove('bg-white/5', 'text-white');
    item.style.color = 'var(--text-submenu)';
  });

  // Set active state for the clicked tab
  const activeBtn = document.getElementById(`nav-${activeTab}`);
  if (activeBtn) {
    activeBtn.classList.add('active', 'bg-sidebar-active', 'text-white');
    activeBtn.classList.remove('text-[var(--text-sidebar)]');
  }
}

function switchFormType(type) {
  document.getElementById('f-type').value = type;

  const btnSubmit = document.getElementById('f-submit-btn');
  const formTitle = document.getElementById('form-title');

  if (type === 'aodai') {
    document.getElementById('form-section-aodai').classList.remove('hidden');
    document.getElementById('form-section-aodai').classList.add('block');
    document.getElementById('form-section-tui').classList.add('hidden');
    document.getElementById('form-section-tui').classList.remove('block');

    if (formTitle)
      formTitle.innerText = document.getElementById('f-id').value
        ? 'Chỉnh sửa đơn Áo dài'
        : 'Thêm đơn Áo dài mới';

    autoSetPrice();
  } else {
    document.getElementById('form-section-aodai').classList.add('hidden');
    document.getElementById('form-section-aodai').classList.remove('block');
    document.getElementById('form-section-tui').classList.remove('hidden');
    document.getElementById('form-section-tui').classList.add('block');

    if (formTitle)
      formTitle.innerText = document.getElementById('f-id').value
        ? 'Chỉnh sửa đơn Túi'
        : 'Thêm đơn Túi mới';

    updateFinalPriceDisplay();
  }
}

// Toggle dropdown menus
// CSS điều khiển hiển thị bằng .dropdown-menu.show (display:block),
// nên toggle class 'show' (kèm 'hidden' cho các chỗ dùng kiểu cũ)
function toggleDropdown(dropdownId) {
  const dropdown = document.getElementById(dropdownId);
  if (!dropdown) return;
  const isOpen = dropdown.classList.contains('show');

  // Close all other dropdowns
  document.querySelectorAll('[id$="-dropdown"]').forEach(d => {
    if (d.id !== dropdownId) {
      d.classList.remove('show');
      d.classList.add('hidden');
    }
  });

  if (isOpen) {
    dropdown.classList.remove('show');
    dropdown.classList.add('hidden');
  } else {
    dropdown.classList.remove('hidden');
    dropdown.classList.add('show');
  }
}

// Close dropdowns when clicking outside
document.addEventListener('click', e => {
  if (!e.target.closest('[onclick^="toggleDropdown"]') && !e.target.closest('[id$="-dropdown"]')) {
    document.querySelectorAll('[id$="-dropdown"]').forEach(d => {
      d.classList.remove('show');
      d.classList.add('hidden');
    });
  }
});

// Handle primary action button
function handlePrimaryAction() {
  const currentType = document.getElementById('f-type').value || currentListType || 'aodai';
  switchTab(`form-${currentType}`);
}

// Toggle fullscreen
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

// Mark all notifications as read
function markAllRead() {
  const badge = document.getElementById('notif-badge');
  if (badge) {
    badge.classList.add('hidden');
    showToast('Đã đánh dấu tất cả đã đọc');
  }
}

// Logout: hiện hộp thoại xác nhận (thay confirm() xấu của trình duyệt)
function logout() {
  // Đóng dropdown người dùng để không lòi sau hộp thoại
  document.querySelectorAll('[id$="-dropdown"]').forEach(d => {
    d.classList.remove('show');
    d.classList.add('hidden');
  });

  const modal = document.getElementById('logout-confirm-modal');
  if (!modal) return;
  modal.style.display = 'flex';
  modal.style.opacity = '1';
  const card = document.getElementById('logout-confirm-card');
  if (card) {
    card.style.transform = 'scale(0.92)';
    setTimeout(() => {
      card.style.transform = 'scale(1)';
    }, 10);
  }
}

// Đóng hộp thoại xác nhận đăng xuất
function closeLogoutConfirm() {
  const modal = document.getElementById('logout-confirm-modal');
  if (!modal) return;
  modal.style.opacity = '0';
  setTimeout(() => {
    modal.style.display = 'none';
    modal.style.opacity = '1';
  }, 200);
}

// Xác nhận đăng xuất: xóa phiên và tải lại trang về màn hình đăng nhập
function confirmLogout() {
  closeLogoutConfirm();
  clearSession();
  currentUser = null;
  showToast('Đăng xuất thành công');
  setTimeout(() => window.location.reload(), 600);
}
