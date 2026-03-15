/**
 * Paw Haven - Real-time Pets & Animals
 * Live search, cart (localStorage), toasts, add-to-cart
 */

(function () {
  'use strict';

  const CART_KEY = 'pawhaven_cart';

  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-nav-links a');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  const newsletterForm = document.getElementById('newsletter-form');
  const animatedElements = document.querySelectorAll('[data-animate]');

  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const mobileSearchInput = document.getElementById('mobile-search-input');
  const mobileSearchResults = document.getElementById('mobile-search-results');

  const cartTrigger = document.getElementById('cart-trigger');
  const cartBadge = document.getElementById('cart-badge');
  const cartOverlay = document.getElementById('cart-overlay');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartClose = document.getElementById('cart-close');
  const cartItemsList = document.getElementById('cart-items');
  const cartEmpty = document.getElementById('cart-empty');
  const cartFooter = document.getElementById('cart-footer');
  const cartDrawerCount = document.getElementById('cart-drawer-count');
  const cartTotalEl = document.getElementById('cart-total');
  const cartCheckout = document.getElementById('cart-checkout');
  const toastContainer = document.getElementById('toast-container');

  // Build search index from product cards + pet categories
  const petCategories = [
    { name: 'Dogs', keywords: 'dog dogs puppy', section: 'pets', id: 'dogs' },
    { name: 'Cats', keywords: 'cat cats kitten', section: 'pets', id: 'cats' },
    { name: 'Birds', keywords: 'bird birds parrot', section: 'pets', id: 'birds' },
    { name: 'Fish', keywords: 'fish aquarium', section: 'pets', id: 'fish' },
    { name: 'Rabbits', keywords: 'rabbit rabbits bunny', section: 'pets', id: 'rabbits' }
  ];

  function getProductsForSearch() {
    const cards = document.querySelectorAll('.product-card[data-product-id]');
    return Array.from(cards).map(function (el) {
      return {
        id: el.getAttribute('data-product-id'),
        name: el.getAttribute('data-name') || '',
        price: parseFloat(el.getAttribute('data-price')) || 0,
        category: el.getAttribute('data-category') || '',
        keywords: (el.getAttribute('data-keywords') || '').toLowerCase()
      };
    });
  }

  function search(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return { products: [], pets: [] };

    const products = getProductsForSearch();
    const matchedProducts = products.filter(function (p) {
      return p.name.toLowerCase().includes(q) || p.keywords.includes(q);
    });
    const matchedPets = petCategories.filter(function (pet) {
      return pet.name.toLowerCase().includes(q) || pet.keywords.includes(q);
    });
    return { products: matchedProducts, pets: matchedPets };
  }

  function renderSearchResults(resultsEl, data, query) {
    if (!query || query.length < 2) {
      resultsEl.innerHTML = '';
      resultsEl.classList.remove('open');
      return;
    }
    const { products, pets } = data;
    if (products.length === 0 && pets.length === 0) {
      resultsEl.innerHTML = '<div class="search-results-empty">No results for "' + query + '"</div>';
    } else {
      let html = '';
      pets.forEach(function (pet) {
        html += '<a href="#pets" class="search-results-item" data-section="pets">';
        html += '<span><span class="item-name">' + escapeHtml(pet.name) + '</span><span class="item-meta">Category</span></span>';
        html += '</a>';
      });
      products.forEach(function (p) {
        html += '<div class="search-results-item" data-product-id="' + escapeHtml(p.id) + '" role="button" tabindex="0">';
        html += '<span><span class="item-name">' + escapeHtml(p.name) + '</span><span class="item-meta">' + (p.category === 'food' ? 'Pet Food' : 'Accessories') + '</span></span>';
        html += '<span class="item-price">$' + p.price.toFixed(2) + '</span>';
        html += '</div>';
      });
      resultsEl.innerHTML = html;

      resultsEl.querySelectorAll('.search-results-item').forEach(function (item) {
        item.addEventListener('click', function () {
          const section = item.getAttribute('data-section');
          const productId = item.getAttribute('data-product-id');
          if (section) {
            if (searchInput) searchInput.value = '';
            if (mobileSearchInput) mobileSearchInput.value = '';
            closeSearchResults();
            return;
          }
          if (productId) {
            const products = getProductsForSearch();
            const p = products.find(function (x) { return x.id === productId; });
            if (p) addToCart(p.id, p.name, p.price);
            if (searchInput) searchInput.value = '';
            if (mobileSearchInput) mobileSearchInput.value = '';
            closeSearchResults();
          }
        });
      });
    }
    resultsEl.classList.add('open');
  }

  function closeSearchResults() {
    if (searchResults) searchResults.classList.remove('open');
    if (mobileSearchResults) mobileSearchResults.classList.remove('open');
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function debounce(fn, ms) {
    let t;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }

  if (searchInput) {
    searchInput.addEventListener('input', debounce(function () {
      renderSearchResults(searchResults, search(searchInput.value), searchInput.value);
    }, 200));
    searchInput.addEventListener('focus', function () {
      if (searchInput.value.trim().length >= 2) {
        renderSearchResults(searchResults, search(searchInput.value), searchInput.value);
      }
    });
  }
  if (mobileSearchInput) {
    mobileSearchInput.addEventListener('input', debounce(function () {
      renderSearchResults(mobileSearchResults, search(mobileSearchInput.value), mobileSearchInput.value);
    }, 200));
  }
  document.addEventListener('click', function (e) {
    if (searchResults && !searchResults.contains(e.target) && searchInput && !searchInput.contains(e.target)) {
      closeSearchResults();
    }
  });

  // --- Cart state (localStorage) ---
  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateCartUI();
  }

  function addToCart(productId, name, price) {
    const cart = getCart();
    const existing = cart.find(function (i) { return i.id === productId; });
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ id: productId, name: name, price: price, qty: 1 });
    }
    saveCart(cart);
    showToast('Added to cart');
  }

  function removeFromCart(productId) {
    const cart = getCart().filter(function (i) { return i.id !== productId; });
    saveCart(cart);
    showToast('Removed from cart');
  }

  function updateCartUI() {
    const cart = getCart();
    const totalQty = cart.reduce(function (sum, i) { return sum + i.qty; }, 0);
    const total = cart.reduce(function (sum, i) { return sum + i.price * i.qty; }, 0);

    if (cartBadge) cartBadge.textContent = totalQty;
    if (cartDrawerCount) cartDrawerCount.textContent = totalQty;
    if (cartTotalEl) cartTotalEl.textContent = '$' + total.toFixed(2);

    const body = cartDrawer ? cartDrawer.querySelector('.cart-drawer-body') : null;
    if (body) {
      body.classList.toggle('empty', cart.length === 0);
    }

    if (cartItemsList) {
      cartItemsList.innerHTML = '';
      cart.forEach(function (item) {
        const li = document.createElement('li');
        li.className = 'cart-item';
        li.innerHTML = '<div class="cart-item-info">' +
          '<span class="cart-item-name">' + escapeHtml(item.name) + '</span>' +
          '<span class="cart-item-price">$' + item.price.toFixed(2) + '</span>' +
          '<span class="cart-item-qty">Qty: ' + item.qty + '</span>' +
          '</div>' +
          '<button type="button" class="cart-item-remove" data-remove-id="' + escapeHtml(item.id) + '">Remove</button>';
        cartItemsList.appendChild(li);
      });
    }
  }

  if (cartItemsList) {
    cartItemsList.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-remove-id]');
      if (btn) removeFromCart(btn.getAttribute('data-remove-id'));
    });
  }

  if (cartTrigger) {
    cartTrigger.addEventListener('click', function (e) {
      e.preventDefault();
      cartDrawer && cartDrawer.classList.add('open');
      cartOverlay && cartOverlay.classList.add('open');
    });
  }
  if (cartClose) {
    cartClose.addEventListener('click', function () {
      cartDrawer && cartDrawer.classList.remove('open');
      cartOverlay && cartOverlay.classList.remove('open');
    });
  }
  if (cartOverlay) {
    cartOverlay.addEventListener('click', function () {
      cartDrawer && cartDrawer.classList.remove('open');
      cartOverlay.classList.remove('open');
    });
  }
  if (cartCheckout) {
    cartCheckout.addEventListener('click', function () {
      if (getCart().length === 0) return;
      showToast('Checkout is for demo only. Cart cleared.');
      saveCart([]);
      cartDrawer && cartDrawer.classList.remove('open');
      cartOverlay && cartOverlay.classList.remove('open');
    });
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-add-to-cart]');
    if (!btn) return;
    const card = btn.closest('.product-card');
    if (!card) return;
    const id = card.getAttribute('data-product-id');
    const name = card.getAttribute('data-name');
    const price = parseFloat(card.getAttribute('data-price'));
    if (id && name && !isNaN(price)) {
      addToCart(id, name, price);
    }
  });

  function showToast(message) {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(function () {
      toast.remove();
    }, 2500);
  }

  updateCartUI();

  // --- Sticky navbar ---
  function updateNavbar() {
    if (window.scrollY > 50) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
  }
  window.addEventListener('scroll', updateNavbar);
  updateNavbar();

  // --- Hamburger & mobile menu ---
  function openMenu() {
    mobileMenu.classList.add('open');
    hamburger.classList.add('active');
    hamburger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    mobileMenu.classList.remove('open');
    hamburger.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  hamburger.addEventListener('click', function () {
    if (mobileMenu.classList.contains('open')) closeMenu();
    else openMenu();
  });
  mobileLinks.forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) closeMenu();
  });

  // --- Smooth scroll ---
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // --- Scroll animations ---
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) entry.target.classList.add('visible');
    });
  }, { rootMargin: '0px 0px -60px 0px', threshold: 0.1 });
  animatedElements.forEach(function (el) { observer.observe(el); });

  // --- Tabs ---
  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const tabId = this.getAttribute('data-tab');
      tabBtns.forEach(function (b) { b.classList.remove('active'); });
      this.classList.add('active');
      tabPanels.forEach(function (panel) {
        panel.classList.remove('active');
        if (panel.id === tabId) panel.classList.add('active');
      });
    });
  });

  // --- Newsletter ---
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const input = this.querySelector('input[type="email"]');
      const email = input && input.value.trim();
      if (!email) return;
      const btn = this.querySelector('button[type="submit"]');
      const orig = btn.textContent;
      btn.textContent = 'Subscribed!';
      btn.disabled = true;
      input.value = '';
      showToast('Thanks for subscribing!');
      setTimeout(function () {
        btn.textContent = orig;
        btn.disabled = false;
      }, 3000);
    });
  }
})();
