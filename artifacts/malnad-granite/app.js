// ============================================================
//  MALNAD GRANITE AND MARBLES — Main Application
//  Plain Vanilla JavaScript + Fetch API
// ============================================================

/* ---- Global scroll behavior ---- */
if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual';
}

function scrollPageToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

window.scrollToTop = scrollPageToTop;

/* ---- Year in footer ---- */
document.getElementById('year').textContent = new Date().getFullYear();

/* ---- Mobile nav toggle ---- */
const navToggle = document.getElementById('nav-toggle');
const navLinks  = document.getElementById('nav-links');
const setMobileMenuOpen = isOpen => {
  navLinks.classList.toggle('open', isOpen);
  navToggle.setAttribute('aria-expanded', String(isOpen));
};
navToggle.addEventListener('click', () => setMobileMenuOpen(navToggle.getAttribute('aria-expanded') !== 'true'));
navLinks.addEventListener('click', event => {
  if (event.target.closest('a')) setMobileMenuOpen(false);
});
document.addEventListener('click', event => {
  if (!event.target.closest('.navbar')) setMobileMenuOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
    setMobileMenuOpen(false);
    navToggle.focus();
  }
});

// ============================================================
//  API HELPER
// ============================================================
const API = {
  base: '/api',
  async request(method, path, body) {
    const opts = {
      method,
      credentials: 'include',
      headers: {},
    };
    if (body) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(this.base + path, opts);
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },
  get:    (p)    => API.request('GET',    p),
  post:   (p, b) => API.request('POST',   p, b),
  patch:  (p, b) => API.request('PATCH',  p, b),
  delete: (p)    => API.request('DELETE', p),
};

// ============================================================
//  TOAST
// ============================================================
const Toast = {
  el: document.getElementById('toast'),
  timer: null,
  show(msg, type = 'info') {
    this.el.textContent = msg;
    this.el.className = `toast ${type} show`;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.el.classList.remove('show'), 3500);
  },
};

// ============================================================
//  MODAL (confirm delete)
// ============================================================
const Modal = {
  overlay: document.getElementById('modal-overlay'),
  title:   document.getElementById('modal-title'),
  msg:     document.getElementById('modal-msg'),
  confirmBtn: document.getElementById('modal-confirm'),
  cancelBtn:  document.getElementById('modal-cancel'),
  _resolve: null,
  confirm(title, msg) {
    this.title.textContent = title;
    this.msg.textContent   = msg;
    this.overlay.classList.remove('hidden');
    return new Promise(resolve => { this._resolve = resolve; });
  },
  close(val) {
    this.overlay.classList.add('hidden');
    if (this._resolve) { this._resolve(val); this._resolve = null; }
  },
};
Modal.confirmBtn.addEventListener('click', () => Modal.close(true));
Modal.cancelBtn.addEventListener('click',  () => Modal.close(false));

// ============================================================
//  ROUTER
// ============================================================
const App = {
  el: document.getElementById('app'),
  routeVersion: 0,

  render(html) { this.el.innerHTML = html; },

  isCurrentRoute(version) { return version === this.routeVersion; },

  loading() {
    this.render('<div class="loading-screen"><div class="spinner"></div></div>');
  },

  getHash() {
    const raw = window.location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    const parts = path ? path.split('/') : [];
    const params = {};
    if (qs) qs.split('&').forEach(p => { const [k,v] = p.split('='); params[k] = decodeURIComponent(v || ''); });
    return { parts, params };
  },

  async route() {
    const routeVersion = ++this.routeVersion;
    scrollPageToTop();
    requestAnimationFrame(scrollPageToTop);
    setTimeout(scrollPageToTop, 50);
    setTimeout(scrollPageToTop, 150);
    const { parts, params } = this.getHash();
    const p0 = parts[0] || '';
    const p1 = parts[1] || '';
    const p2 = parts[2] || '';

    const isAdminRoute = p0 === 'admin';
    document.body.classList.toggle('admin-mode', isAdminRoute);
    document.querySelector('.navbar')?.classList.toggle('hidden', isAdminRoute);
    document.querySelector('.site-footer')?.classList.toggle('hidden', isAdminRoute);
    document.querySelector('.whatsapp-float')?.classList.toggle('hidden', isAdminRoute);

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

    if (p0 === '' || p0 === 'home') {
      document.querySelector('a[href="#/"]')?.classList.add('active');
      await Pages.home(routeVersion);
    } else if (p0 === 'products' && !p1) {
      document.querySelector('a[href="#/products"]')?.classList.add('active');
      await Pages.products(params, routeVersion);
    } else if (p0 === 'products' && p1) {
      await Pages.productDetail(p1, routeVersion);
    } else if (p0 === 'admin' && p1 === 'login') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      await Pages.adminLogin(routeVersion);
    } else if (p0 === 'admin' && !p1) {
      await Pages.adminDashboard(routeVersion);
    } else if (p0 === 'admin' && p1 === 'products' && !p2) {
      await Pages.adminProducts(routeVersion);
    } else if (p0 === 'admin' && p1 === 'products' && p2 === 'new') {
      await Pages.adminProductForm(null, routeVersion);
    } else if (p0 === 'admin' && p1 === 'products' && p2) {
      await Pages.adminProductForm(p2, routeVersion); // edit by id
    } else if (p0 === 'admin' && p1 === 'categories') {
      await Pages.adminCategories(routeVersion);
    } else {
      this.render('<div class="section container"><h2>404 – Page not found</h2></div>');
    }
  },
};

window.addEventListener('hashchange', () => App.route());
window.addEventListener('load', () => {
  scrollPageToTop();
  App.route();
});

// ============================================================
//  HELPERS
// ============================================================
function formatPrice(price) {
  return '₹' + Number(price).toLocaleString('en-IN');
}

function productCardHTML(p) {
  const imgHTML = p.imageUrl
    ? `<img src="/api/storage${p.imageUrl}" alt="${esc(p.name)}" loading="lazy" />`
    : `<div class="card-img-placeholder">
        <svg width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
        <span>No image</span>
       </div>`;
  const priceHTML = p.price != null
    ? `<div class="card-price">${formatPrice(p.price)}<span class="card-unit">${p.unit ? ' / ' + esc(p.unit) : ''}</span></div>`
    : `<div class="card-enquire">Contact for price</div>`;
  return `
    <a class="card product-card" href="#/products/${p.id}">
      <div class="card-img" style="position:relative">
        ${imgHTML}
        <div class="card-badges">
          <span class="badge badge-category">${esc(p.category)}</span>
          ${!p.inStock ? '<span class="badge badge-oos">Out of Stock</span>' : ''}
        </div>
      </div>
      <div class="card-body">
        <div class="card-category">${esc(p.category)}</div>
        <div class="card-name">${esc(p.name)}</div>
        ${priceHTML}
      </div>
    </a>`;
}

function esc(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function skeletonCards(n = 4) {
  return Array(n).fill(0).map(() => `
    <div class="card" style="animation:pulse 1.4s ease infinite alternate">
      <div style="aspect-ratio:4/3;background:#e8e0d8;border-radius:var(--radius-md) var(--radius-md) 0 0"></div>
      <div style="padding:16px 18px">
        <div style="height:12px;background:#e8e0d8;border-radius:4px;margin-bottom:8px;width:60%"></div>
        <div style="height:18px;background:#e8e0d8;border-radius:4px;margin-bottom:10px"></div>
        <div style="height:16px;background:#e8e0d8;border-radius:4px;width:40%"></div>
      </div>
    </div>`).join('');
}

// ============================================================
//  PAGES
// ============================================================
const Pages = {

  // ── HOME ──────────────────────────────────────────────────
  async home(routeVersion) {
    App.render(`
      <section class="hero">
        <div class="container hero-content">
          <span class="hero-tag">Malnad's Trusted Building Materials Supplier</span>
          <h1>Quality that lasts,<br>built for your home.</h1>
          <p>Premium granite, tiles, bathware and sanitaryware from the heart of Karnataka. Decades of family expertise ensuring you get the finest quality at honest prices.</p>
          <div class="hero-btns">
            <a href="#/products" class="btn btn-accent btn-lg">Explore Collection</a>
            <a href="#/products?category=Tiles" class="btn btn-outline btn-lg">Browse Tiles</a>
          </div>
        </div>
      </section>

      <section class="trust-bar">
        <div class="container trust-bar-inner">
          <div class="trust-item">
            <div class="trust-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L2.2 9.4l6.1-.9L12 3Z"/></svg></div>
            <div><h4>Premium Quality</h4><p>Hand-picked materials</p></div>
          </div>
          <div class="trust-item">
            <div class="trust-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v18m5-14.5c-.7-1-2.2-1.5-4-1.5-2.5 0-4.5 1.2-4.5 3s2 3 4.5 3 4.5 1.2 4.5 3-2 3-4.5 3c-1.8 0-3.3-.5-4-1.5"/></svg></div>
            <div><h4>Honest Pricing</h4><p>Direct from source</p></div>
          </div>
          <div class="trust-item">
            <div class="trust-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="17.5" cy="18.5" r="1.5"/></svg></div>
            <div><h4>Reliable Delivery</h4><p>Across the region</p></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <div><h2 class="section-title">Featured Products</h2><p class="section-sub">Our most popular and highly rated selections.</p></div>
            <a href="#/products" class="view-all">View all &rarr;</a>
          </div>
          <div class="product-grid" id="featured-grid">${skeletonCards(4)}</div>
        </div>
      </section>

      <section class="section section-alt">
        <div class="container">
          <div class="section-heading-centered">
            <span class="eyebrow">Made for considered spaces</span>
            <h2 class="section-title">Browse by Category</h2>
            <p class="section-sub">Explore materials chosen for their lasting character and quality.</p>
          </div>
          <div class="cat-grid">
            ${[
              { name:'Granite', slug:'granite', number:'01', label:'Natural stone', desc:'Distinctive slabs & countertops', image:'/images/categories/granite.jpg' },
              { name:'Tiles', slug:'tiles', number:'02', label:'Surfaces', desc:'Floor, wall & vitrified finishes', image:'/images/categories/tiles.jpg' },
              { name:'Bathware', slug:'bathware', number:'03', label:'Bathroom', desc:'Basins, showers & tubs', image:'/images/categories/bathware.jpg' },
              { name:'Tile Printing', slug:'tile-printing', number:'04', label:'Custom designs', desc:'Printed tiles with distinctive patterns', image:'/images/categories/tile-printing.jpg' },
            ].map(c => `
              <a href="#/products?category=${encodeURIComponent(c.name)}" class="cat-card cat-card-${c.slug}">
                <div class="cat-card-media" aria-hidden="true">
                  <img src="${c.image}" alt="" loading="lazy" decoding="async">
                  <span class="cat-card-label">${c.label}</span>
                  <span class="cat-card-number">${c.number}</span>
                </div>
                <div class="cat-card-info">
                  <div><h3>${c.name}</h3><p>${c.desc}</p></div>
                  <span class="cat-card-arrow" aria-hidden="true">↗</span>
                </div>
              </a>`).join('')}
          </div>
        </div>
      </section>
    `);

    try {
      const products = await API.get('/products/featured');
      if (!App.isCurrentRoute(routeVersion)) return;
      const grid = document.getElementById('featured-grid');
      if (!grid) return;
      if (!products.length) {
        grid.innerHTML = `
          <div class="featured-empty">
            <div class="featured-empty-copy">
              <span class="eyebrow">A better space starts with the right material</span>
              <h3>Find a finish that feels like yours.</h3>
              <p>Explore our range or talk with our team for help choosing the right surface for your project.</p>
              <div class="featured-empty-actions">
                <a href="#/products" class="btn btn-primary">Explore materials <span aria-hidden="true">→</span></a>
                <a href="https://wa.me/918970560915?text=Hi%2C%20I%20need%20help%20choosing%20materials%20for%20my%20project." target="_blank" rel="noopener noreferrer" class="text-link">Talk to our team <span aria-hidden="true">↗</span></a>
              </div>
            </div>
            <div class="featured-empty-art" aria-hidden="true">
              <div class="material-sample material-sample-one"><span>STONE</span></div>
              <div class="material-sample material-sample-two"><span>FORM</span></div>
              <div class="material-sample material-sample-three"><span>FINISH</span></div>
            </div>
          </div>`;
        return;
      }
      grid.innerHTML = products.map(productCardHTML).join('');
    } catch (e) {
      if (!App.isCurrentRoute(routeVersion)) return;
      const grid = document.getElementById('featured-grid');
      if (grid) grid.innerHTML = '<div class="empty-state"><p>Could not load products.</p></div>';
    }
  },

  // ── PRODUCTS CATALOG ─────────────────────────────────────
  async products({ category = '', search = '' } = {}, routeVersion) {
    App.render(`
      <div class="page-header">
        <div class="container">
          <span class="eyebrow">The Malnad collection</span>
          <h1>Materials for beautiful spaces.</h1>
          <p>Thoughtfully selected granite, tiles, bathware and more, made to last.</p>
        </div>
      </div>
      <div class="section">
        <div class="container">
          <div class="filters-bar">
            <div class="filter-search">
              <span class="search-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg></span>
              <input type="search" id="search-input" aria-label="Search products" placeholder="Search materials…" value="${esc(search)}" />
            </div>
            <div id="cat-filters" style="display:flex;gap:8px;flex-wrap:wrap"></div>
          </div>
          <p class="results-count" id="results-count" aria-live="polite"></p>
          <div class="product-grid" id="products-grid">${skeletonCards(6)}</div>
        </div>
      </div>
    `);

    let allProducts = [], categories = [];
    try {
      [allProducts, categories] = await Promise.all([API.get('/products'), API.get('/categories')]);
    } catch (e) {
      if (!App.isCurrentRoute(routeVersion)) return;
      document.getElementById('products-grid').innerHTML = '<div class="empty-state"><p>Could not load products.</p></div>';
      return;
    }
    if (!App.isCurrentRoute(routeVersion)) return;

    // Build category filter buttons
    let activeCategory = category;
    const catFilters = document.getElementById('cat-filters');
    const renderCatBtns = () => {
      catFilters.innerHTML = ['All', ...categories.map(c => c.name)].map(name =>
        `<button class="filter-btn ${activeCategory === (name === 'All' ? '' : name) ? 'active' : ''}" data-cat="${name === 'All' ? '' : name}" aria-pressed="${activeCategory === (name === 'All' ? '' : name)}">${name}</button>`
      ).join('');
    };
    renderCatBtns();

    let activeSearch = search;
    const renderProducts = () => {
      let list = allProducts;
      if (activeCategory) list = list.filter(p => p.category === activeCategory);
      if (activeSearch)   list = list.filter(p => p.name.toLowerCase().includes(activeSearch.toLowerCase()));
      const grid = document.getElementById('products-grid');
      if (!grid) return;
      const count = document.getElementById('results-count');
      if (count) count.textContent = `${list.length} ${list.length === 1 ? 'material' : 'materials'} found`;
      grid.innerHTML = list.length ? list.map(productCardHTML).join('') :
        '<div class="empty-state" style="grid-column:1/-1"><div class="icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m20 20-4-4"></path><circle cx="11" cy="11" r="7"></circle></svg></div><h3>No materials found</h3><p>Try another search or category, or contact our team for help.</p></div>';
    };
    renderProducts();

    catFilters.addEventListener('click', e => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      renderCatBtns();
      renderProducts();
    });

    document.getElementById('search-input').addEventListener('input', e => {
      activeSearch = e.target.value;
      renderProducts();
    });
  },

  // ── PRODUCT DETAIL ────────────────────────────────────────
  async productDetail(id, routeVersion) {
    App.loading();
    let product;
    try {
      product = await API.get(`/products/${id}`);
    } catch {
      if (!App.isCurrentRoute(routeVersion)) return;
      App.render('<div class="section container"><div class="empty-state"><h3>Product not found</h3><a href="#/products" class="btn btn-primary" style="margin-top:16px">Back to Products</a></div></div>');
      return;
    }
    if (!App.isCurrentRoute(routeVersion)) return;

    const imgHTML = product.imageUrl
      ? `<img src="/api/storage${product.imageUrl}" alt="${esc(product.name)}" style="width:100%;height:100%;object-fit:cover" />`
      : `<div class="no-img" style="text-align:center;color:var(--color-muted)">
          <svg width="64" height="64" fill="none" stroke="currentColor" stroke-width="1" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
          <p style="margin-top:12px;font-size:.85rem">No image available</p>
         </div>`;

    App.render(`
      <div class="product-detail">
        <div class="breadcrumb">
          <a href="#/">Home</a><span>/</span>
          <a href="#/products">Products</a><span>/</span>
          <span>${esc(product.name)}</span>
        </div>
        <div class="product-detail-grid">
          <div class="product-detail-img">${imgHTML}</div>
          <div class="product-detail-info">
            <div class="cat-tag">${esc(product.category)}</div>
            <h1>${esc(product.name)}</h1>
            ${product.price != null
              ? `<div class="product-detail-price">${formatPrice(product.price)}</div>
                 <div class="product-detail-unit">${product.unit ? 'Priced ' + esc(product.unit) : ''}</div>`
              : `<div class="product-detail-enquire">&#128222; Contact us for pricing</div>`
            }
            <div class="stock-status ${product.inStock ? 'in-stock' : 'out-stock'}">
              <span class="stock-dot"></span>
              ${product.inStock ? 'In Stock' : 'Out of Stock'}
            </div>
            ${product.description ? `<div class="product-detail-desc">${esc(product.description)}</div>` : ''}
            <div class="product-detail-actions">
              <a href="https://wa.me/918970560915?text=Hi%2C%20I%20am%20interested%20in%20${encodeURIComponent(product.name)}%20from%20Malnad%20Granites%20and%20Marbles.%20Please%20share%20more%20details." target="_blank" rel="noopener" class="btn btn-whatsapp">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.083.534 4.04 1.47 5.751L0 24l6.405-1.44A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.373l-.36-.214-3.727.979.994-3.636-.235-.374A9.818 9.818 0 1112 21.818z"/></svg>
                Enquire on WhatsApp
              </a>
              <a href="#/products" class="btn btn-outline">&larr; Back to Products</a>
            </div>
          </div>
        </div>
      </div>
    `);
  },

  // ── ADMIN LOGIN ───────────────────────────────────────────
  async adminLogin(routeVersion) {
    // If already logged in, go to dashboard
    try {
      const me = await API.get('/admin/me');
      if (!App.isCurrentRoute(routeVersion)) return;
      if (me?.isAdmin) { window.location.hash = '#/admin'; return; }
    } catch {
      if (!App.isCurrentRoute(routeVersion)) return;
    }
    if (!App.isCurrentRoute(routeVersion)) return;

    App.render(`
      <div class="login-page">
        <div class="login-card">
          <span class="logo">Malnad Granite and Marbles</span>
          <p class="tagline">Admin Portal</p>
          <h2>Sign In</h2>
          <div id="login-error" class="error-msg" style="display:none"></div>
          <form id="login-form">
                <div class="form-group password-field">
                  <label for="password">Password</label>
                  <div class="password-input-wrapper" style="display:flex;gap:8px;align-items:center">
                    <input class="form-control" type="password" id="password" placeholder="Enter admin password" required />
                    <button type="button" class="btn btn-secondary" id="password-toggle" aria-label="Show password">Show</button>
                  </div>
                </div>
                <button type="submit" class="btn btn-primary btn-block" id="login-btn">Sign In</button>
              </form>
          <a href="#/" class="btn btn-outline btn-block login-home-button">Home Page</a>
        </div>
      </div>
    `);

    document.getElementById('login-form').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = document.getElementById('login-btn');
      const errDiv = document.getElementById('login-error');
      const passwordInput = document.getElementById('password');
      btn.textContent = 'Signing in…';
      btn.disabled = true;
      errDiv.style.display = 'none';
      try {
        await API.post('/admin/login', { password: passwordInput.value.trim() });
        if (!App.isCurrentRoute(routeVersion)) return;
        Toast.show('Welcome back!', 'success');
        window.location.hash = '#/admin';
      } catch (err) {
        if (!App.isCurrentRoute(routeVersion)) return;
        errDiv.textContent = err?.message || 'Incorrect password. Please try again.';
        errDiv.style.display = 'block';
        btn.textContent = 'Sign In';
        btn.disabled = false;
      }
    });

    // Password show/hide toggle
    (function bindPasswordToggle(){
      const pwd = document.getElementById('password');
      const toggle = document.getElementById('password-toggle');
      if (!pwd || !toggle) return;
      toggle.addEventListener('click', () => {
        if (pwd.type === 'password') {
          pwd.type = 'text';
          toggle.textContent = 'Hide';
        } else {
          pwd.type = 'password';
          toggle.textContent = 'Show';
        }
      });
    })();
  },

  // ── ADMIN: check auth ─────────────────────────────────────
  async requireAdmin(routeVersion) {
    try {
      const me = await API.get('/admin/me');
      if (!App.isCurrentRoute(routeVersion)) return false;
      if (me?.isAdmin) return true;
    } catch {
      if (!App.isCurrentRoute(routeVersion)) return false;
    }
    if (!App.isCurrentRoute(routeVersion)) return false;
    window.location.hash = '#/admin/login';
    return false;
  },

  adminSidebar(active) {
    return `
      <aside class="admin-sidebar">
        <div class="sidebar-brand">Malnad Admin</div>
        <nav class="sidebar-nav">
          <a href="#/admin" class="sidebar-link ${active==='dashboard'?'active':''}"><span class="icon">&#128200;</span> Dashboard</a>
          <a href="#/admin/products" class="sidebar-link ${active==='products'?'active':''}"><span class="icon">&#128230;</span> Products</a>
          <a href="#/admin/categories" class="sidebar-link ${active==='categories'?'active':''}"><span class="icon">&#127991;</span> Categories</a>
        </nav>
        <div class="sidebar-logout">
          <button class="sidebar-link" id="logout-btn" style="width:100%;text-align:left"><span class="icon">&#128682;</span> Logout</button>
        </div>
      </aside>`;
  },

  bindLogout(routeVersion) {
    document.getElementById('logout-btn')?.addEventListener('click', async () => {
      await API.post('/admin/logout');
      if (!App.isCurrentRoute(routeVersion)) return;
      Toast.show('Logged out', 'info');
      window.location.hash = '#/admin/login';
    });
  },

  // ── ADMIN DASHBOARD ───────────────────────────────────────
  async adminDashboard(routeVersion) {
    if (!await this.requireAdmin(routeVersion) || !App.isCurrentRoute(routeVersion)) return;
    App.loading();
    let stats;
    try { stats = await API.get('/products/stats'); } catch {
      if (App.isCurrentRoute(routeVersion)) Toast.show('Failed to load stats', 'error');
      return;
    }
    if (!App.isCurrentRoute(routeVersion)) return;
    let categoryCount = stats.categoryCount;
    if (categoryCount == null) {
      try {
        categoryCount = (await API.get('/categories')).length;
      } catch {
        if (App.isCurrentRoute(routeVersion)) Toast.show('Failed to load categories', 'error');
        return;
      }
    }
    if (!App.isCurrentRoute(routeVersion)) return;

    App.render(`
      <div class="admin-layout">
        ${this.adminSidebar('dashboard')}
        <div class="admin-content">
          <div class="admin-toolbar">
            <h2>Dashboard Overview</h2>
            <a href="#/" class="btn btn-outline btn-sm">Home Page</a>
          </div>
          <div class="stats-grid">
            <div class="stat-card"><div class="label">Total Products</div><div class="value">${stats.totalProducts}</div></div>
            <div class="stat-card"><div class="label">In Stock</div><div class="value">${stats.inStockCount}</div></div>
            <div class="stat-card"><div class="label">Featured</div><div class="value">${stats.featuredCount}</div></div>
            <div class="stat-card"><div class="label">Categories</div><div class="value">${categoryCount}</div></div>
          </div>
          <div class="cat-breakdown">
            <h3>Products by Category</h3>
            ${stats.categoryBreakdown.map(c => `
              <div class="cat-row">
                <span class="name">${esc(c.category)}</span>
                <span class="count">${c.count} product${c.count !== 1 ? 's' : ''}</span>
              </div>`).join('')}
          </div>
        </div>
      </div>
    `);
    this.bindLogout(routeVersion);
  },

  // ── ADMIN: PRODUCTS LIST ──────────────────────────────────
  async adminProducts(routeVersion) {
    if (!await this.requireAdmin(routeVersion) || !App.isCurrentRoute(routeVersion)) return;
    App.loading();
    let products = [];
    try { products = await API.get('/products'); } catch {
      if (App.isCurrentRoute(routeVersion)) Toast.show('Failed to load products', 'error');
      return;
    }
    if (!App.isCurrentRoute(routeVersion)) return;

    App.render(`
      <div class="admin-layout">
        ${this.adminSidebar('products')}
        <div class="admin-content">
          <div class="admin-toolbar">
            <h2>Products</h2>
            <a href="#/admin/products/new" class="btn btn-primary btn-sm">+ Add Product</a>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Featured</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="products-table-body">
                ${products.length === 0 ? `<tr><td colspan="6" style="text-align:center;padding:40px;color:var(--color-muted)">No products yet. <a href="#/admin/products/new" style="color:var(--color-accent)">Add one.</a></td></tr>` :
                  products.map(p => `
                    <tr>
                      <td class="td-name">${esc(p.name)}</td>
                      <td><span class="badge badge-category">${esc(p.category)}</span></td>
                      <td class="td-price">${p.price != null ? formatPrice(p.price) + (p.unit ? `<span style="font-weight:400;color:var(--color-muted);font-size:.78rem"> /${p.unit}</span>` : '') : '<span style="color:var(--color-muted)">—</span>'}</td>
                      <td><span class="badge ${p.inStock ? 'badge-instock' : 'badge-oos'}">${p.inStock ? 'In Stock' : 'Out of Stock'}</span></td>
                      <td>${p.featured ? '<span class="badge badge-featured">Featured</span>' : '<span style="color:var(--color-muted);font-size:.85rem">No</span>'}</td>
                      <td class="td-actions">
                        <a href="#/admin/products/${p.id}" class="btn btn-outline btn-sm">Edit</a>
                        <button class="btn btn-danger btn-sm delete-product-btn" data-id="${p.id}" data-name="${esc(p.name)}">Delete</button>
                      </td>
                    </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `);
    this.bindLogout(routeVersion);

    document.getElementById('products-table-body')?.addEventListener('click', async e => {
      const btn = e.target.closest('.delete-product-btn');
      if (!btn) return;
      const { id, name } = btn.dataset;
      const ok = await Modal.confirm('Delete Product', `Delete "${name}"? This cannot be undone.`);
      if (!ok) return;
      try {
        await API.delete(`/products/${id}`);
        if (!App.isCurrentRoute(routeVersion)) return;
        Toast.show('Product deleted', 'success');
        btn.closest('tr').remove();
      } catch { if (App.isCurrentRoute(routeVersion)) Toast.show('Delete failed', 'error'); }
    });
  },

  // ── ADMIN: PRODUCT FORM (add / edit) ─────────────────────
  async adminProductForm(id, routeVersion) {
    if (!await this.requireAdmin(routeVersion) || !App.isCurrentRoute(routeVersion)) return;
    App.loading();

    let product = null, categories = [];
    try {
      categories = await API.get('/categories');
      if (!App.isCurrentRoute(routeVersion)) return;
      if (id) product = await API.get(`/products/${id}`);
    } catch {
      if (App.isCurrentRoute(routeVersion)) Toast.show('Failed to load data', 'error');
      return;
    }
    if (!App.isCurrentRoute(routeVersion)) return;

    const isEdit = !!product;
    const title  = isEdit ? 'Edit Product' : 'Add New Product';

    App.render(`
      <div class="admin-layout">
        ${this.adminSidebar('products')}
        <div class="admin-content">
          <div class="admin-toolbar">
            <h2>${title}</h2>
            <a href="#/admin/products" class="btn btn-outline btn-sm">&larr; Back</a>
          </div>
          <div class="admin-form-card">
            <form id="product-form">
              <div class="form-group">
                <label for="f-name">Product Name *</label>
                <input class="form-control" id="f-name" type="text" placeholder="e.g. Absolute Black Granite" required value="${esc(product?.name || '')}" />
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="f-price">Price (₹) <span style="font-weight:400;color:var(--color-muted)">(optional)</span></label>
                  <input class="form-control" id="f-price" type="number" min="0" step="0.01" placeholder="Leave blank to show 'Contact for price'" value="${product?.price != null ? product.price : ''}" />
                </div>
                <div class="form-group">
                  <label for="f-unit">Unit <span style="font-weight:400;color:var(--color-muted)">(e.g. per sq ft)</span></label>
                  <input class="form-control" id="f-unit" type="text" placeholder="per sq ft / per piece / per set" value="${esc(product?.unit || '')}" />
                </div>
              </div>
              <div class="form-group">
                <label for="f-category">Category *</label>
                <select class="form-control" id="f-category" required>
                  <option value="">Select category…</option>
                  ${categories.map(c => `<option value="${esc(c.name)}" ${product?.category === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="f-desc">Description</label>
                <textarea class="form-control" id="f-desc" placeholder="Describe the product…">${esc(product?.description || '')}</textarea>
              </div>

              <!-- Image Upload -->
              <div class="form-group">
                <label>Product Image</label>
                <div class="image-upload-box" id="upload-box">
                  ${product?.imageUrl ? `<img src="/api/storage${product.imageUrl}" class="preview-img" id="preview-img" />` : '<div id="preview-img"></div>'}
                  <div class="upload-hint" id="upload-hint">${product?.imageUrl ? 'Click to change image' : '&#128247; Click to upload an image'}</div>
                  <div class="upload-progress" id="upload-progress" style="display:none"></div>
                  <input type="file" id="image-input" accept="image/*" />
                </div>
              </div>

              <div style="display:flex;gap:20px;margin-bottom:20px;flex-wrap:wrap">
                <label class="form-check">
                  <input type="checkbox" id="f-instock" ${product?.inStock !== false ? 'checked' : ''} />
                  <span>In Stock</span>
                </label>
                <label class="form-check">
                  <input type="checkbox" id="f-featured" ${product?.featured ? 'checked' : ''} />
                  <span>Featured on Homepage</span>
                </label>
              </div>

              <input type="hidden" id="f-imageurl" value="${esc(product?.imageUrl || '')}" />
              <button type="submit" class="btn btn-primary" id="submit-btn">${isEdit ? 'Save Changes' : 'Add Product'}</button>
            </form>
          </div>
        </div>
      </div>
    `);
    this.bindLogout(routeVersion);

    // Image upload logic
    const uploadBox   = document.getElementById('upload-box');
    const imageInput  = document.getElementById('image-input');
    const previewImg  = document.getElementById('preview-img');
    const uploadHint  = document.getElementById('upload-hint');
    const uploadProg  = document.getElementById('upload-progress');
    const imageUrlField = document.getElementById('f-imageurl');

    uploadBox.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', async () => {
      const file = imageInput.files[0];
      if (!file) return;
      uploadHint.style.display  = 'none';
      uploadProg.style.display  = 'block';
      uploadProg.textContent    = 'Uploading… 0%';

      try {
        const { uploadURL, objectPath } = await API.post('/storage/uploads/request-url', {
          name: file.name, size: file.size, contentType: file.type,
        });
        if (!App.isCurrentRoute(routeVersion)) return;

        const xhr = new XMLHttpRequest();
        xhr.open('PUT', uploadURL);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.upload.addEventListener('progress', ev => {
          if (ev.lengthComputable) uploadProg.textContent = `Uploading… ${Math.round(ev.loaded / ev.total * 100)}%`;
        });
        await new Promise((res, rej) => {
          xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? res() : rej(new Error('Upload failed'));
          xhr.onerror = rej;
          xhr.send(file);
        });
        if (!App.isCurrentRoute(routeVersion)) return;

        imageUrlField.value = objectPath;
        uploadProg.textContent = 'Upload complete!';
        if (previewImg.tagName === 'IMG') {
          previewImg.src = `/api/storage${objectPath}`;
        } else {
          const img = document.createElement('img');
          img.src = `/api/storage${objectPath}`;
          img.className = 'preview-img';
          previewImg.replaceWith(img);
        }
        Toast.show('Image uploaded!', 'success');
      } catch (err) {
        if (!App.isCurrentRoute(routeVersion)) return;
        uploadProg.textContent = err?.message || 'Upload failed. Try again.';
        uploadHint.style.display = 'block';
        Toast.show('Image upload failed', 'error');
      }
    });

    // Form submit
    document.getElementById('product-form').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = document.getElementById('submit-btn');
      btn.textContent = 'Saving…'; btn.disabled = true;

      const priceRaw = document.getElementById('f-price').value.trim();
      const body = {
        name:        document.getElementById('f-name').value.trim(),
        price:       priceRaw !== '' ? parseFloat(priceRaw) : null,
        unit:        document.getElementById('f-unit').value.trim() || null,
        category:    document.getElementById('f-category').value,
        description: document.getElementById('f-desc').value.trim() || null,
        imageUrl:    document.getElementById('f-imageurl').value || null,
        inStock:     document.getElementById('f-instock').checked,
        featured:    document.getElementById('f-featured').checked,
      };

      try {
        if (isEdit) {
          await API.patch(`/products/${id}`, body);
          if (!App.isCurrentRoute(routeVersion)) return;
          Toast.show('Product updated!', 'success');
        } else {
          await API.post('/products', body);
          if (!App.isCurrentRoute(routeVersion)) return;
          Toast.show('Product added!', 'success');
        }
        window.location.hash = '#/admin/products';
      } catch (err) {
        if (!App.isCurrentRoute(routeVersion)) return;
        Toast.show(err.message || 'Save failed', 'error');
        btn.textContent = isEdit ? 'Save Changes' : 'Add Product';
        btn.disabled = false;
      }
    });
  },

  // ── ADMIN: CATEGORIES ─────────────────────────────────────
  async adminCategories(routeVersion) {
    if (!await this.requireAdmin(routeVersion) || !App.isCurrentRoute(routeVersion)) return;
    App.loading();
    let categories = [];
    try { categories = await API.get('/categories'); } catch {
      if (App.isCurrentRoute(routeVersion)) Toast.show('Failed to load', 'error');
      return;
    }
    if (!App.isCurrentRoute(routeVersion)) return;

    const renderPage = (cats) => {
      App.render(`
        <div class="admin-layout">
          ${this.adminSidebar('categories')}
          <div class="admin-content">
            <div class="admin-toolbar">
              <h2>Categories</h2>
            </div>

            <!-- Add Category Form -->
            <div class="admin-form-card" style="margin-bottom:28px;max-width:480px">
              <h3 style="font-family:var(--font-heading);font-size:1.1rem;color:var(--color-primary);margin-bottom:18px">Add New Category</h3>
              <form id="add-cat-form">
                <div class="form-row">
                  <div class="form-group" style="margin-bottom:0">
                    <label for="cat-name">Name *</label>
                    <input class="form-control" id="cat-name" type="text" placeholder="e.g. Porcelain" required />
                  </div>
                  <div class="form-group" style="margin-bottom:0;display:flex;align-items:flex-end">
                    <button type="submit" class="btn btn-primary btn-block" id="add-cat-btn">Add</button>
                  </div>
                </div>
                <div class="form-group" style="margin-top:14px;margin-bottom:0">
                  <label for="cat-desc">Description (optional)</label>
                  <input class="form-control" id="cat-desc" type="text" placeholder="Short description" />
                </div>
              </form>
            </div>

            <!-- Categories Table -->
            <div class="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Description</th><th>Action</th></tr></thead>
                <tbody id="cat-table-body">
                  ${cats.length === 0 ? '<tr><td colspan="3" style="text-align:center;padding:40px;color:var(--color-muted)">No categories yet.</td></tr>' :
                    cats.map(c => `
                      <tr>
                        <td class="td-name">${esc(c.name)}</td>
                        <td style="color:var(--color-muted)">${esc(c.description || '—')}</td>
                        <td><button class="btn btn-danger btn-sm delete-cat-btn" data-id="${c.id}" data-name="${esc(c.name)}">Delete</button></td>
                      </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `);
      this.bindLogout(routeVersion);

      document.getElementById('add-cat-form').addEventListener('submit', async e => {
        e.preventDefault();
        const btn = document.getElementById('add-cat-btn');
        btn.textContent = 'Adding…'; btn.disabled = true;
        try {
          const newCat = await API.post('/categories', {
            name: document.getElementById('cat-name').value.trim(),
            description: document.getElementById('cat-desc').value.trim() || undefined,
          });
          if (!App.isCurrentRoute(routeVersion)) return;
          cats.push(newCat);
          Toast.show('Category added!', 'success');
          renderPage(cats);
        } catch (err) {
          if (!App.isCurrentRoute(routeVersion)) return;
          Toast.show(err.message || 'Failed', 'error');
          btn.textContent = 'Add';
          btn.disabled = false;
        }
      });

      document.getElementById('cat-table-body')?.addEventListener('click', async e => {
        const btn = e.target.closest('.delete-cat-btn');
        if (!btn) return;
        const { id, name } = btn.dataset;
        const ok = await Modal.confirm('Delete Category', `Delete "${name}"? Products in this category won't be deleted.`);
        if (!ok) return;
        try {
          await API.delete(`/categories/${id}`);
          if (!App.isCurrentRoute(routeVersion)) return;
          cats = cats.filter(c => c.id !== Number(id));
          Toast.show('Category deleted', 'success');
          renderPage(cats);
        } catch { if (App.isCurrentRoute(routeVersion)) Toast.show('Delete failed', 'error'); }
      });
    };

    renderPage(categories);
  },
};
