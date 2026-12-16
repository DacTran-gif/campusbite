// CampusBite — page wiring. Uses globals from js/logic.js and js/i18n.js.
(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const nt = n => "NT$" + n;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // Live demo state (memory only).
  const freshOrder = () => ({
    nickname: "",
    classTime: DEFAULT_CLASS_TIME,
    cart: {},
    slot: null,          // chosen pickup slot "HH:MM"; null = first slot
    payment: "linepay",
    code: null,
    survey: {},
  });
  const browserLang = (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
  const state = { lang: browserLang, ...freshOrder() };
  let editingDetails = false;
  let current = "screen-home";

  const tr = (key, vars) => t(state.lang, key, vars);

  // ---------- language ----------
  function applyLanguage() {
    document.documentElement.lang = HTML_LANG[state.lang];
    document.title = tr("app.name") + " — " + tr("home.headline");
    document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = tr(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => { el.placeholder = tr(el.dataset.i18nPlaceholder); });
    document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", tr(el.dataset.i18nAria)); });
    setAboutButton();
    renderCurrent();
  }

  function renderCurrent() {
    if (current === "screen-menu") renderMenu();
    if (current === "screen-review") renderReview();
    if (current === "screen-confirm") renderConfirm();
  }

  $("btn-lang").addEventListener("click", () => {
    state.lang = state.lang === "en" ? "zh" : "en";
    applyLanguage();
    $("btn-lang").focus();
  });

  // ---------- navigation ----------
  function showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    const screen = $(id);
    screen.classList.add("active");
    current = id;
    window.scrollTo(0, 0);
    const heading = screen.querySelector('[tabindex="-1"]');
    if (heading) heading.focus();
  }

  function go(id) {
    current = id;
    renderCurrent();
    showScreen(id);
  }

  document.querySelectorAll("[data-goto]").forEach(btn => {
    btn.addEventListener("click", () => go(btn.dataset.goto));
  });

  $("btn-start").addEventListener("click", () => go("screen-about"));

  // ---------- about you ----------
  function setAboutButton() {
    $("btn-about-submit").textContent = tr(editingDetails ? "about.save" : "about.continue");
  }

  function setTimeError(on) {
    const input = $("f-class-time");
    const err = $("err-class-time");
    if (on) {
      input.setAttribute("aria-invalid", "true");
      err.dataset.i18n = "about.errTime";
      err.textContent = tr("about.errTime");
      err.classList.add("show");
    } else {
      input.removeAttribute("aria-invalid");
      delete err.dataset.i18n;
      err.textContent = "";
      err.classList.remove("show");
    }
  }

  $("f-class-time").addEventListener("input", () => setTimeError(false));

  $("about-form").addEventListener("submit", e => {
    e.preventDefault();
    const time = $("f-class-time").value;
    if (!isValidTime(time)) {
      setTimeError(true);
      $("f-class-time").focus();
      return;
    }
    setTimeError(false);
    state.nickname = $("f-nickname").value.trim();
    if (time !== state.classTime) {
      state.classTime = time;
      state.slot = null;
    }
    if (editingDetails) {
      editingDetails = false;
      setAboutButton();
      go("screen-review");
    } else {
      go("screen-menu");
    }
  });

  $("btn-edit-details").addEventListener("click", () => {
    editingDetails = true;
    $("f-nickname").value = state.nickname;
    $("f-class-time").value = state.classTime;
    setTimeError(false);
    setAboutButton();
    showScreen("screen-about");
  });

  // ---------- menu ----------
  function renderMenu() {
    const list = $("menu-list");
    list.innerHTML = "";
    MENU.forEach(item => {
      const qty = state.cart[item.id] || 0;
      const name = tr("item." + item.id);
      const row = document.createElement("div");
      row.className = "menu-item";
      row.innerHTML = `
        <span class="emoji" aria-hidden="true">${item.emoji}</span>
        <div class="mi-info">
          <div class="mi-name">${esc(name)}${item.popular ? ` <span class="tag-popular">${esc(tr("popular"))}</span>` : ""}</div>
          <div class="mi-price">${nt(item.price)}</div>
        </div>
        <div class="qty" role="group" aria-label="${esc(tr("menu.qtyGroup", { name }))}">
          <button type="button" data-dec="${item.id}" aria-label="${esc(tr("menu.remove", { name }))}" ${qty === 0 ? "disabled" : ""}>−</button>
          <span class="count" id="count-${item.id}" aria-live="polite">${qty}</span>
          <button type="button" data-inc="${item.id}" aria-label="${esc(tr("menu.add", { name }))}">+</button>
        </div>`;
      list.appendChild(row);
    });
    updateCartBar();
  }

  function updateCartBar() {
    $("menu-cart-total").textContent = nt(cartTotal(state.cart));
    const has = cartCount(state.cart) > 0;
    $("btn-review").disabled = !has;
    $("cart-hint").style.display = has ? "none" : "block";
  }

  $("menu-list").addEventListener("click", e => {
    const inc = e.target.closest("[data-inc]");
    const dec = e.target.closest("[data-dec]");
    let id;
    if (inc) {
      id = inc.dataset.inc;
      state.cart[id] = (state.cart[id] || 0) + 1;
    } else if (dec) {
      id = dec.dataset.dec;
      state.cart[id] = Math.max(0, (state.cart[id] || 0) - 1);
      if (state.cart[id] === 0) delete state.cart[id];
    } else return;
    $("count-" + id).textContent = state.cart[id] || 0;
    document.querySelector(`[data-dec="${id}"]`).disabled = !state.cart[id];
    updateCartBar();
  });

  $("btn-review").addEventListener("click", () => {
    if (cartCount(state.cart) === 0) return;
    go("screen-review");
  });

  // ---------- review ----------
  function renderLines(wrapId) {
    const wrap = $(wrapId);
    wrap.innerHTML = "";
    cartLines(state.cart).forEach(l => {
      const row = document.createElement("div");
      row.className = "review-line";
      row.innerHTML = `
        <span class="rl-name">${l.emoji} ${esc(tr("item." + l.id))} <span class="rl-qty">×${l.qty}</span></span>
        <span class="rl-sub">${nt(l.subtotal)}</span>`;
      wrap.appendChild(row);
    });
  }

  function radioRows(fieldset, name, options, checkedValue) {
    fieldset.querySelectorAll(".radio-row").forEach(r => r.remove());
    options.forEach(({ id, value, label }) => {
      const row = document.createElement("div");
      row.className = "radio-row";
      row.innerHTML = `
        <input type="radio" id="${id}" name="${name}" value="${esc(value)}" ${value === checkedValue ? "checked" : ""}>
        <label for="${id}">${esc(label)}</label>`;
      fieldset.appendChild(row);
    });
  }

  function renderReview() {
    $("review-name").textContent = state.nickname || tr("review.noNickname");
    renderLines("review-items");
    $("review-total").textContent = nt(cartTotal(state.cart));

    const slots = pickupSlots(state.classTime);
    if (!slots.includes(state.slot)) state.slot = slots[0];
    radioRows($("slot-fieldset"), "slot", slots.map((s, i) => ({
      id: "slot-" + i, value: s, label: i === 0 ? tr("review.earliest", { time: s }) : s,
    })), state.slot);
    updateGap();

    radioRows($("payment-fieldset"), "payment", PAYMENTS.map(p => ({
      id: "pay-" + p.id, value: p.id, label: tr("pay." + p.id),
    })), state.payment);
  }

  function updateGap() {
    $("fit-verdict-text").textContent =
      tr("review.spare", { n: minutesToSpare(state.slot, state.classTime), time: state.classTime });
  }

  $("slot-form").addEventListener("change", e => {
    if (e.target.name !== "slot") return;
    state.slot = e.target.value;
    updateGap();
  });

  $("payment-form").addEventListener("change", e => {
    if (e.target.name === "payment") state.payment = e.target.value;
  });

  $("btn-confirm").addEventListener("click", () => {
    if (cartCount(state.cart) === 0) return;
    state.code = pickupCode();
    go("screen-confirm");
  });

  // ---------- confirmation ----------
  function renderConfirm() {
    $("confirm-code").textContent = state.code || "";
    $("confirm-time").textContent = state.slot || "";
    $("confirm-saved").textContent = tr("confirm.saved", { n: MINUTES_SAVED });
    $("confirm-name").textContent = state.nickname || tr("review.noNickname");
    renderLines("confirm-items");
    $("confirm-total").textContent = nt(cartTotal(state.cart));
    $("confirm-payment").textContent = tr("pay." + state.payment);
  }

  // ---------- start over ----------
  function resetOrder() {
    Object.assign(state, freshOrder());
    editingDetails = false;
    $("f-nickname").value = "";
    $("f-class-time").value = DEFAULT_CLASS_TIME;
    setTimeError(false);
    setAboutButton();
  }

  $("btn-restart-confirm").addEventListener("click", () => {
    resetOrder();
    go("screen-home");
  });

  // ---------- initial paint ----------
  applyLanguage();
})();
