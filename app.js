(function () {
  'use strict';

  const ORDERS_KEY = 'restaurant_orders';
  const DEFAULT_UPI = 'bharathmay2005@oksbi';

  /* Fixed menu – cannot be changed. Images: Wikimedia Commons (Idli, Dosa, rice flour). */
  const FIXED_MENU = [
    { id: 'idly', name: 'Idly', price: 6, image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Idli%2C_sambar_and_coconut_chutney.jpg/400px-Idli%2C_sambar_and_coconut_chutney.jpg' },
    { id: 'dosa', name: 'Dosa', price: 10, image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/Dosa_%28South_Indian_cuisine%29.jpg/400px-Dosa_%28South_Indian_cuisine%29.jpg' },
    { id: 'idly-flour', name: 'Idly Flour (1 packet)', price: 25, image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Two_kinds_of_rice_flour.jpg/400px-Two_kinds_of_rice_flour.jpg' },
    { id: 'dosa-flour', name: 'Dosa Flour (1 packet)', price: 25, image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Picture_of_homemade_Rice_flour.JPG/400px-Picture_of_homemade_Rice_flour.JPG' }
  ];

  let cart = [];

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function getMenu() {
    return FIXED_MENU;
  }

  function getOrders() {
    try {
      const data = localStorage.getItem(ORDERS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  function saveOrders(orders) {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }

  function initNavigation() {
    document.querySelectorAll('.nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const viewId = this.getAttribute('data-view');
        document.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.remove('active'); });
        document.querySelectorAll('.view').forEach(function (v) { v.classList.remove('active'); });
        this.classList.add('active');
        const view = document.getElementById('view-' + viewId);
        if (view) view.classList.add('active');
        if (viewId === 'order') renderOrderView();
        if (viewId === 'menu') renderMenuView();
        if (viewId === 'report') initReportView();
      });
    });
  }

  function renderMenuView() {
    const menu = getMenu();
    const gallery = document.getElementById('menu-gallery');
    if (!gallery) return;
    gallery.innerHTML = '';
    const placeholder = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23292524" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23a8a29e" font-size="16"%3ENo image%3C/text%3E%3C/svg%3E';
    menu.forEach(function (item) {
      const card = document.createElement('div');
      card.className = 'menu-gallery-card';
      const imgSrc = item.image || placeholder;
      card.innerHTML =
        '<div class="menu-gallery-photo">' +
          '<img src="' + imgSrc + '" alt="' + escapeHtml(item.name) + '">' +
        '</div>' +
        '<div class="menu-gallery-info">' +
          '<span class="menu-gallery-name">' + escapeHtml(item.name) + '</span>' +
          '<span class="menu-gallery-price">₹' + Number(item.price).toFixed(2) + '</span>' +
        '</div>';
      gallery.appendChild(card);
    });
  }

  function renderOrderView() {
    const menu = getMenu();
    const grid = document.getElementById('menu-grid');
    grid.innerHTML = '';
    menu.forEach(function (item) {
      const card = document.createElement('div');
      card.className = 'menu-card';
      card.setAttribute('data-id', item.id);
      const imgSrc = item.image || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"%3E%3Crect fill="%232a2a4a" width="160" height="160"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23666" font-size="14"%3ENo image%3C/text%3E%3C/svg%3E';
      card.innerHTML =
        '<img src="' + imgSrc + '" alt="' + escapeHtml(item.name) + '">' +
        '<div class="menu-card-body">' +
          '<div class="menu-card-name">' + escapeHtml(item.name) + '</div>' +
          '<div class="menu-card-price">₹' + Number(item.price).toFixed(2) + '</div>' +
        '</div>';
      card.addEventListener('click', function () { addToCart(item); });
      grid.appendChild(card);
    });
    renderCart();
  }

  function addToCart(item) {
    const existing = cart.find(function (c) { return c.menuItemId === item.id; });
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ menuItemId: item.id, name: item.name, price: Number(item.price), qty: 1 });
    }
    renderCart();
  }

  function updateCartQty(menuItemId, delta) {
    const item = cart.find(function (c) { return c.menuItemId === menuItemId; });
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart.splice(cart.indexOf(item), 1);
    }
    renderCart();
  }

  function updateCartBadge() {
    const totalQty = cart.reduce(function (sum, c) { return sum + c.qty; }, 0);
    const badge = document.getElementById('cart-badge');
    const countEl = document.getElementById('cart-count');
    if (badge) {
      badge.textContent = totalQty;
      badge.classList.toggle('empty', totalQty === 0);
    }
    if (countEl) countEl.textContent = totalQty;
  }

  function renderCart() {
    const container = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    if (cart.length === 0) {
      container.innerHTML = '<div class="cart-empty">Cart is empty. Tap a menu item to add.</div>';
      totalEl.textContent = '';
      updateCartBadge();
      return;
    }
    let html = '';
    let total = 0;
    cart.forEach(function (c) {
      const lineTotal = c.price * c.qty;
      total += lineTotal;
      html += '<div class="cart-item" data-menu-id="' + escapeHtml(c.menuItemId) + '">' +
        '<div class="cart-item-info">' +
          '<span class="cart-item-name">' + escapeHtml(c.name) + '</span>' +
          '<span class="cart-item-line-total">₹' + lineTotal.toFixed(2) + '</span>' +
        '</div>' +
        '<div class="cart-item-qty">' +
          '<button type="button" class="qty-btn qty-minus" aria-label="Decrease">−</button>' +
          '<span class="qty-num">' + c.qty + '</span>' +
          '<button type="button" class="qty-btn qty-plus" aria-label="Increase">+</button>' +
        '</div>' +
      '</div>';
    });
    container.innerHTML = html;
    totalEl.textContent = '₹' + total.toFixed(2);

    container.querySelectorAll('.qty-minus').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const id = this.closest('.cart-item').getAttribute('data-menu-id');
        updateCartQty(id, -1);
      });
    });
    container.querySelectorAll('.qty-plus').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const id = this.closest('.cart-item').getAttribute('data-menu-id');
        updateCartQty(id, 1);
      });
    });

    updateCartBadge();
  }

  function clearCart() {
    if (cart.length > 0 && !confirm('Clear all items from cart?')) return;
    cart = [];
    renderCart();
    if (document.getElementById('view-order').classList.contains('active')) {
      renderOrderView();
    }
  }

  function initCartActions() {
    document.getElementById('btn-clear-cart').addEventListener('click', clearCart);
    document.getElementById('btn-print-bill').addEventListener('click', printBill);
    document.getElementById('btn-pay-now').addEventListener('click', openPayModal);
  }

  function printBill() {
    if (cart.length === 0) {
      alert('Cart is empty. Add items first.');
      return;
    }
    let total = 0;
    const rows = cart.map(function (c) {
      const lineTotal = c.price * c.qty;
      total += lineTotal;
      return '<tr><td>' + escapeHtml(c.name) + '</td><td>' + c.qty + '</td><td>₹' + lineTotal.toFixed(2) + '</td></tr>';
    }).join('');
    const billEl = document.getElementById('bill-print');
    billEl.innerHTML =
      '<div class="bill-title">Restaurant Bill</div>' +
      '<div>Date: ' + new Date().toLocaleString() + '</div>' +
      '<table><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="bill-total">Total: ₹' + total.toFixed(2) + '</div>';
    window.print();
  }

  function openPayModal() {
    if (cart.length === 0) {
      alert('Cart is empty.');
      return;
    }
    const total = cart.reduce(function (sum, c) { return sum + c.price * c.qty; }, 0);
    document.getElementById('pay-amount-value').textContent = total.toFixed(2);
    const container = document.getElementById('qrcode-container');
    container.innerHTML = '';
    if (typeof QRCode !== 'undefined') {
      new QRCode(container, {
        text: 'upi://pay?pa=' + DEFAULT_UPI + '&am=' + total + '&cu=INR',
        width: 180,
        height: 180
      });
    } else {
      container.innerHTML = '<p>QR library not loaded. Add UPI: ' + DEFAULT_UPI + '</p>';
    }
    document.getElementById('pay-modal').classList.add('active');
  }

  function closePayModal() {
    document.getElementById('pay-modal').classList.remove('active');
  }

  document.getElementById('btn-close-pay-modal').addEventListener('click', closePayModal);

  document.getElementById('btn-confirm-payment').addEventListener('click', function () {
    const total = cart.reduce(function (sum, c) { return sum + c.price * c.qty; }, 0);
    const orders = getOrders();
    orders.push({
      id: generateId(),
      date: new Date().toISOString(),
      items: cart.map(function (c) {
        return { name: c.name, qty: c.qty, price: c.price };
      }),
      total: total
    });
    saveOrders(orders);
    cart = [];
    renderCart();
    closePayModal();
    showToast('Order placed successfully!');
  });

  function initReportView() {
    const now = new Date();
    const month = (now.getFullYear()) + '-' + String(now.getMonth() + 1).padStart(2, '0');
    document.getElementById('report-month').value = month;
    loadReport();
  }

  function loadReport() {
    const monthVal = document.getElementById('report-month').value;
    if (!monthVal) return;
    const [y, m] = monthVal.split('-').map(Number);
    const orders = getOrders().filter(function (o) {
      const d = new Date(o.date);
      return d.getFullYear() === y && d.getMonth() + 1 === m;
    });
    const totalSales = orders.reduce(function (sum, o) { return sum + (o.total || 0); }, 0);
    document.getElementById('report-summary').innerHTML =
      '<div><div class="summary-item">Orders</div><div class="summary-value">' + orders.length + '</div></div>' +
      '<div><div class="summary-item">Total Sales (₹)</div><div class="summary-value">' + totalSales.toFixed(2) + '</div></div>';
    const tbody = document.getElementById('report-tbody');
    tbody.innerHTML = '';
    if (orders.length === 0) {
      const tr = document.createElement('tr');
      tr.className = 'report-empty-row';
      tr.innerHTML = '<td colspan="4">No orders this month</td>';
      tbody.appendChild(tr);
    } else {
      orders.forEach(function (o) {
        const tr = document.createElement('tr');
        const dateStr = new Date(o.date).toLocaleDateString();
        const itemsStr = (o.items || []).map(function (i) { return i.name + ' × ' + i.qty; }).join(', ');
        tr.innerHTML = '<td>' + dateStr + '</td><td>' + escapeHtml(o.id) + '</td><td>' + escapeHtml(itemsStr) + '</td><td>₹' + Number(o.total).toFixed(2) + '</td>';
        tbody.appendChild(tr);
      });
    }
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('toast-visible');
    clearTimeout(el._toastTimer);
    el._toastTimer = setTimeout(function () {
      el.classList.remove('toast-visible');
    }, 2500);
  }

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function init() {
    initNavigation();
    initCartActions();
    document.getElementById('btn-load-report').addEventListener('click', loadReport);
    renderOrderView();
    updateCartBadge();
    document.querySelector('.nav-btn[data-view="order"]').click();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
