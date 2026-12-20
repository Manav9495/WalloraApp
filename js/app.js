/* MP-OWNER-MARKER:6e78a41e3bb9b320 :: Owner: Manav Tyagi (Manav Portfolio) · Domain: manavportfolio.in · Contact: contact@manavportfolio.in · Personal property, education and inspiration viewing only; reuse requires prior written permission. Do not remove this marker. */
/* Wallora App (Web / PWA) - app shell logic.
   Same catalogue, storage and wallpaper rules as the Wallora website, rebuilt
   around app navigation: five bottom tabs, stacked screens, sheets and back
   handling. Accounts, likes, follows and uploads stay in this browser
   (localStorage + IndexedDB via js/store.js) - there is no server. */
(function () {
  "use strict";

  var Store = window.WalloraStore || {};
  var categories = window.WALLORA_CATEGORIES || [];
  var categoryById = {};
  categories.forEach(function (c) { categoryById[c.id] = c; });
  var META = window.WALLORA_IMAGE_META || {};

  /* The app lives next to the Wallora website and shares its image library
     through an `assets` symlink to ../Wallora/assets, so the catalogue paths
     from js/data.js resolve unchanged and the app also runs on its own. */
  var SITE_ROOT = "";
  var params = new URLSearchParams(location.search);

  /* ---------- helpers ---------- */
  function byId(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function debounce(fn, wait) {
    var timer;
    return function () {
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, wait);
    };
  }
  function fmtBytes(n) {
    n = Number(n) || 0;
    if (n >= 1073741824) return (n / 1073741824).toFixed(1) + " GB";
    if (n >= 1048576) return (n / 1048576).toFixed(1) + " MB";
    return Math.max(0, Math.round(n / 1024)) + " KB";
  }
  function asset(path) { return SITE_ROOT + String(path == null ? "" : path).replace(/^\.?\//, ""); }
  function srcOf(w) {
    var src = String(w.src || "");
    return /^(blob:|data:|https?:)/.test(src) ? src : asset(src);
  }

  /* ---------- toast ---------- */
  function toast(message, action) {
    var el = byId("toast");
    if (!el) return;
    el.innerHTML = "<span>" + esc(message) + "</span>";
    if (action) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = action.label;
      btn.addEventListener("click", action.onClick);
      el.appendChild(btn);
    }
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("show"); }, action ? 10000 : 3200);
  }

  /* ---------- catalogue (built-ins + local uploads) ---------- */
  var builtins = (window.WALLORA_WALLPAPERS || []).slice();
  var uploads = [];
  var uploadRecords = [];
  var all = builtins.slice();
  var itemById = {};
  function rebuild() {
    all = builtins.concat(uploads);
    itemById = {};
    all.forEach(function (w) { itemById[w.id] = w; });
  }
  rebuild();

  function slugOf(w) { return String(w.id).split("/")[1] || ""; }
  function hasThumbs(w) {
    if (w.uploaded) return false;
    if (!META[w.id]) return false;
    return /^assets\/wallpapers\//.test(String(w.src));
  }
  function thumbUrl(w, size, ext) {
    return asset("assets/thumbs/" + w.category + "/" + slugOf(w) + "-" + size + "." + ext);
  }
  function imageUrl(w, size) { return hasThumbs(w) ? thumbUrl(w, size || 480, "jpg") : srcOf(w); }

  var HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
  var EYE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5C7 4.5 2.7 7.6 1 12c1.7 4.4 6 7.5 11 7.5S21.3 16.4 23 12c-1.7-4.4-6-7.5-11-7.5zm0 12.5a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>';
  var DL_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11m0 0 4.5-4.5M12 14 7.5 9.5"/><path d="M4 20h16"/></svg>';
  var USER_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  function extOf(w) {
    return w.ext || ((String(w.src).match(/\.([a-z0-9]+)(?:\?.*)?$/i) || [])[1] || "jpg");
  }
  function downloadName(w) {
    return String(w.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "." + extOf(w);
  }
  function authorOf(w) { return w.author || "Wallora"; }
  function licenseOf(w) { return w.license || "Personal use"; }

  function statsRaw(w) {
    var h = 0, s = String(w.id);
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 10007;
    var likes = w.uploaded ? 0 : 180 + (h % 8600);
    return { likes: likes, views: w.uploaded ? 0 : likes * 5 + (h % 900) };
  }
  function fmtNum(n) { return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n); }
  function statsFor(w) {
    var r = statsRaw(w);
    var liked = Store.isLiked ? Store.isLiked(w.id) : false;
    return { likes: fmtNum(r.likes + (liked ? 1 : 0)), views: fmtNum(r.views) };
  }
  function metaOf(w) { return META[w.id] || null; }
  function orientationOf(w) { var m = metaOf(w); return m ? m.o : ""; }
  function resolutionOf(w) { var m = metaOf(w); return m ? m.w + " \u00d7 " + m.h : "\u2014"; }

  function pictureHTML(w, opts) {
    opts = opts || {};
    var alt = esc(w.title) + " wallpaper";
    var sizes = opts.sizes || "(max-width: 720px) 45vw, 220px";
    var loading = opts.eager ? ' loading="eager" fetchpriority="high"' : ' loading="lazy"';
    var m = metaOf(w);
    var dims = m ? ' width="' + m.w + '" height="' + m.h + '"' : "";
    if (!hasThumbs(w)) {
      return '<img src="' + esc(srcOf(w)) + '" alt="' + alt + '"' + dims + loading + ' decoding="async">';
    }
    return "<picture>" +
      '<source type="image/avif" srcset="' + thumbUrl(w, 480, "avif") + " 480w, " + thumbUrl(w, 960, "avif") + ' 960w" sizes="' + sizes + '">' +
      '<img src="' + thumbUrl(w, 480, "jpg") + '" srcset="' + thumbUrl(w, 480, "jpg") + " 480w, " + thumbUrl(w, 960, "jpg") + ' 960w" sizes="' + sizes + '" alt="' + alt + '"' + dims + loading + ' decoding="async">' +
      "</picture>";
  }

  function pinHTML(w) {
    var cat = categoryById[w.category] || { id: w.category, label: w.category };
    var st = statsFor(w);
    return (
      '<article class="pin">' +
      '<div class="pin-media">' +
      '<button type="button" class="pin-open" data-open="' + esc(w.id) + '" aria-label="Preview ' + esc(w.title) + '">' +
      pictureHTML(w) + "</button>" +
      '<span class="pin-shade"></span>' +
      '<div class="pin-top"><span class="pin-cat">' + esc(cat.label) + "</span>" +
      '<button type="button" class="pin-save" data-save="' + esc(w.id) + '" aria-label="Save ' + esc(w.title) + '">' + DL_SVG + "</button></div>" +
      "</div>" +
      '<div class="pin-meta"><h3><button type="button" class="pin-title" data-open="' + esc(w.id) + '">' + esc(w.title) + "</button></h3>" +
      '<div class="pin-sub"><span class="avatar" aria-hidden="true">' + esc((authorOf(w).charAt(0) || "W").toUpperCase()) + "</span>" +
      "<span>" + esc(authorOf(w)) + "</span>" +
      '<span class="pin-stats"><span>' + HEART_SVG + st.likes + "</span><span>" + EYE_SVG + st.views + "</span></span></div></div>" +
      "</article>"
    );
  }

  var lists = {};
  function renderPins(container, items) {
    if (!container) return;
    container.innerHTML = items.map(pinHTML).join("");
    if (container.dataset.list) lists[container.dataset.list] = items;
  }

  /* ---------- app shell / router ---------- */
  var shell = byId("appShell");
  var main = byId("appMain");
  var stack = [{ view: "home" }];
  var scrollMemory = [];
  var TAB_VIEWS = ["home", "categories", "search", "saved", "profile"];

  if (window.history && history.replaceState) history.replaceState({ wallora: 1 }, "");

  function renderCurrent(scrollTop) {
    var entry = stack[stack.length - 1];
    var view = entry.view;
    document.querySelectorAll(".app-view").forEach(function (section) {
      section.hidden = section.dataset.view !== view;
    });
    shell.dataset.view = view;
    syncTabs(view);
    if (view === "home") renderHome();
    else if (view === "categories") renderCategories();
    else if (view === "search") renderSearch();
    else if (view === "saved") renderSaved();
    else if (view === "profile") renderProfile();
    else if (view === "detail") renderDetail();
    else if (view === "upload") renderUpload();
    if (main) main.scrollTop = typeof scrollTop === "number" ? scrollTop : 0;
    if (window.WalloraEffects) {
      var shown = document.querySelector('.app-view[data-view="' + view + '"]');
      if (shown) WalloraEffects.blurText(shown.querySelector("h1"));
    }
  }

  function syncTabs(view) {
    document.querySelectorAll(".app-tab").forEach(function (tab) {
      var active = tab.dataset.tab === view;
      tab.classList.toggle("active", active);
      if (active) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
  }

  function switchTab(name) {
    stack = [{ view: name }];
    scrollMemory = [];
    if (window.history && history.replaceState) history.replaceState({ wallora: 1 }, "");
    renderCurrent(0);
  }

  function pushView(name, opts) {
    if (main) scrollMemory.push(main.scrollTop);
    stack.push({ view: name, opts: opts || {} });
    if (window.history && history.pushState) history.pushState({ wallora: stack.length }, "");
    renderCurrent(0);
  }

  function goBack() {
    if (stack.length > 1) history.back();
    else switchTab("home");
  }

  window.addEventListener("popstate", function () {
    if (stack.length > 1) {
      stack.pop();
      renderCurrent(scrollMemory.length ? scrollMemory.pop() : 0);
    }
  });

  /* ---------- session ---------- */
  var session = Store.getSession ? Store.getSession() : null;
  function refreshSession() {
    session = Store.getSession ? Store.getSession() : null;
    var avatar = byId("headerAvatar");
    var btn = byId("headerProfileBtn");
    if (avatar) {
      if (session) {
        avatar.textContent = String(session.name || "U").trim().charAt(0).toUpperCase();
      } else {
        avatar.innerHTML = USER_SVG;
      }
    }
    if (btn) {
      btn.classList.toggle("is-user", Boolean(session));
      btn.setAttribute("aria-label", session ? "Hi, " + session.name : "Log in or create an account");
    }
  }

  /* ---------- global tap handling ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var tab = t.closest("[data-tab]");
    if (tab) { switchTab(tab.dataset.tab); return; }

    var authModeBtn = t.closest("[data-auth-mode]");
    if (authModeBtn) {
      authMode = authModeBtn.dataset.authMode;
      showAuthPane(authMode);
      return;
    }

    var showBtn = t.closest("[data-show]");
    if (showBtn) {
      var passInput = byId(showBtn.dataset.show);
      if (passInput) {
        var visible = passInput.type === "password";
        passInput.type = visible ? "text" : "password";
        showBtn.textContent = visible ? "Hide" : "Show";
      }
      return;
    }

    var jump = t.closest("[data-auth-jump]");
    if (jump) { showAuthPane(jump.dataset.authJump); return; }

    var editUpload = t.closest("[data-edit-upload]");
    if (editUpload) { openEditSheet(editUpload.dataset.editUpload); return; }

    var infoRow = t.closest("[data-info]");
    if (infoRow) { openInfo(infoRow.dataset.info); return; }

    var save = t.closest("[data-save]");
    if (save) { requestDownload(save.dataset.save); return; }

    var open = t.closest("[data-open]");
    if (open) {
      var grid = open.closest("[data-list]");
      var list = grid && lists[grid.dataset.list] ? lists[grid.dataset.list] : null;
      openDetail(open.dataset.open, list);
      return;
    }

    var rel = t.closest("[data-rel]");
    if (rel) { openDetail(rel.dataset.rel, null); return; }

    var chip = t.closest("[data-chip]");
    if (chip) {
      feedState.category = chip.dataset.chip;
      feedState.query = "";
      if (stack[stack.length - 1].view !== "home") switchTab("home");
      else renderHome();
      return;
    }

    var cat = t.closest("[data-cat]");
    if (cat) {
      feedState.category = cat.dataset.cat;
      feedState.query = "";
      switchTab("home");
      return;
    }

    var sug = t.closest("[data-suggest]");
    if (sug) {
      searchQuery = sug.dataset.suggest;
      var searchInput = byId("searchInput");
      if (searchInput) searchInput.value = searchQuery;
      renderSearchResults();
      return;
    }
  });

  /* ---------- home / explore feed ---------- */
  var feedState = {
    category: params.get("category") || "",
    query: (params.get("search") || "").trim(),
    orientation: "",
    sort: "featured"
  };

  function sortItems(items, sort) {
    if (sort === "az") return items.slice().sort(function (a, b) { return a.title.localeCompare(b.title); });
    if (sort === "za") return items.slice().sort(function (a, b) { return b.title.localeCompare(a.title); });
    if (sort === "random") return items.slice().sort(function () { return Math.random() - 0.5; });
    return items;
  }
  function matchesQuery(w, query) {
    if (!query) return true;
    var c = categoryById[w.category] || {};
    return String(w.title).toLowerCase().indexOf(query) !== -1 ||
      String(c.label || "").toLowerCase().indexOf(query) !== -1 ||
      String(w.category || "").toLowerCase().indexOf(query) !== -1;
  }

  function renderChips() {
    var chipsEl = byId("categoryChips");
    if (!chipsEl) return;
    var chipItems = [{ id: "", label: "All" }].concat(
      categories.map(function (c) { return { id: c.id, label: c.label }; })
    );
    chipsEl.innerHTML = chipItems.map(function (c) {
      var n = c.id ? all.filter(function (w) { return w.category === c.id; }).length : all.length;
      var isActive = c.id ? feedState.category === c.id : !feedState.category;
      return '<button type="button" class="chip-link' + (isActive ? " active" : "") + '" data-chip="' + c.id + '"' +
        (isActive ? ' aria-current="page"' : "") + ">" + esc(c.label) +
        '<span class="chip-count">' + n + "</span></button>";
    }).join("");
  }

  function updateHomeHead() {
    var cat = categoryById[feedState.category];
    var query = feedState.query.trim();
    var eyebrow = byId("homeEyebrow");
    var title = byId("homeTitle");
    var sub = byId("homeSub");
    if (eyebrow) eyebrow.textContent = cat ? "Category \u00b7 " + cat.label : (query ? "Search results" : "The collection");
    if (title) {
      if (cat) title.innerHTML = '<em class="grad">' + esc(cat.label) + "</em> wallpapers";
      else if (query) title.innerHTML = 'Results for <em class="grad">\u201c' + esc(query) + "\u201d</em>";
      else title.innerHTML = 'All <em class="grad">wallpapers</em>';
    }
    if (sub) {
      sub.textContent = cat
        ? cat.description
        : (query
          ? "Matching titles and categories across all " + categories.length + " collections."
          : all.length + " hand-picked wallpapers across " + categories.length + " categories \u2014 preview for free, save with a free account.");
    }
  }

  function applyFeedFilter() {
    var query = feedState.query.trim().toLowerCase();
    var items = all.filter(function (w) {
      if (feedState.category && w.category !== feedState.category) return false;
      return matchesQuery(w, query);
    });
    if (feedState.orientation) {
      items = items.filter(function (w) { return orientationOf(w) === feedState.orientation; });
    }
    items = sortItems(items, feedState.sort);
    renderPins(byId("galleryGrid"), items);
    var countEl = byId("feedCount");
    if (countEl) {
      var countLabel = items.length === 1 ? " wallpaper" : " wallpapers";
      if (window.WalloraEffects) WalloraEffects.countUp(countEl, items.length, { suffix: countLabel, duration: 500 });
      else countEl.textContent = items.length + countLabel;
    }
    var emptyEl = byId("galleryEmpty");
    if (emptyEl) {
      emptyEl.hidden = items.length !== 0;
      if (!items.length) {
        emptyEl.textContent = all.length
          ? "No wallpapers match these filters. Try another word, category or orientation."
          : "No wallpapers yet \u2014 upload your first one from Profile.";
      }
    }
    var clear = byId("clearFilters");
    var dirty = feedState.category || feedState.query || feedState.orientation || feedState.sort !== "featured";
    if (clear) clear.hidden = !dirty;
  }

  function renderHome() {
    updateHomeHead();
    renderChips();
    var orientationSel = byId("filterOrientation");
    var sortSel = byId("filterSort");
    if (orientationSel) orientationSel.value = feedState.orientation;
    if (sortSel) sortSel.value = feedState.sort;
    applyFeedFilter();
  }

  /* ---------- categories ---------- */
  function categoryThumb(catId) {
    var item = all.filter(function (w) { return w.category === catId; }).sort(function (a, b) {
      return (hasThumbs(b) ? 1 : 0) - (hasThumbs(a) ? 1 : 0);
    })[0];
    return item ? imageUrl(item, 480) : "";
  }
  function renderCategories() {
    var grid = byId("categoryGrid");
    if (!grid) return;
    grid.innerHTML = categories.map(function (c) {
      var n = all.filter(function (w) { return w.category === c.id; }).length;
      var img = categoryThumb(c.id);
      return '<button type="button" class="cat-card" data-cat="' + esc(c.id) + '" aria-label="Browse ' + esc(c.label) + ' wallpapers">' +
        (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async">' : "") +
        '<span class="cat-card-count">' + n + "</span>" +
        '<span class="cat-card-body"><strong>' + esc(c.label) + "</strong><span>" + esc(c.description || "") + "</span></span>" +
        "</button>";
    }).join("");
  }

  /* ---------- search ---------- */
  var searchQuery = "";
  function renderSearchSuggestions() {
    var box = byId("searchSuggest");
    if (!box) return;
    box.innerHTML = categories.map(function (c) {
      return '<button type="button" class="chip-link" data-suggest="' + esc(c.label) + '">' + esc(c.label) + "</button>";
    }).join("");
  }
  function renderSearchResults() {
    var q = searchQuery.trim().toLowerCase();
    var items = q ? sortItems(all.filter(function (w) { return matchesQuery(w, q); }), "featured") : [];
    renderPins(byId("searchResults"), items);
    var countEl = byId("searchCount");
    if (countEl) {
      if (q) {
        var matchLabel = items.length === 1 ? " match" : " matches";
        if (window.WalloraEffects) WalloraEffects.countUp(countEl, items.length, { suffix: matchLabel, duration: 500 });
        else countEl.textContent = items.length + matchLabel;
      } else {
        countEl.textContent = "";
        delete countEl.dataset.countValue;
      }
    }
    var empty = byId("searchEmpty");
    if (empty) {
      empty.hidden = Boolean(q && items.length);
      if (!q) empty.textContent = "Start typing \u2014 or pick a category above.";
      else if (!items.length) empty.textContent = "No wallpapers match \u201c" + searchQuery.trim() + "\u201d. Try another word or category.";
    }
    var clear = byId("searchClear");
    if (clear) clear.hidden = !searchQuery;
  }
  function renderSearch() {
    renderSearchSuggestions();
    var input = byId("searchInput");
    if (input && input.value !== searchQuery) input.value = searchQuery;
    renderSearchResults();
  }

  /* ---------- saved / liked ---------- */
  function likedItems() {
    var likes = Store.getLikes ? Store.getLikes() : [];
    return likes.slice().reverse().map(function (id) { return itemById[id]; }).filter(Boolean);
  }
  function renderSaved() {
    var items = likedItems();
    renderPins(byId("savedGrid"), items);
    var empty = byId("savedEmpty");
    if (empty) empty.hidden = items.length !== 0;
    var count = byId("savedCount");
    if (count) count.textContent = items.length
      ? items.length + (items.length === 1 ? " wallpaper you like" : " wallpapers you like") + ", on this device."
      : "Wallpapers you like live here, on this device.";
  }

  /* ---------- detail view ---------- */
  var detailList = [];
  var detailIndex = 0;

  function openDetail(id, list) {
    var item = itemById[id];
    if (!item) return;
    var pool = list && list.length ? list.slice() : all.filter(function (w) { return w.category === item.category; });
    var idx = pool.findIndex(function (w) { return w.id === id; });
    if (idx === -1) { pool = [item]; idx = 0; }
    detailList = pool;
    detailIndex = idx;
    pushView("detail", { list: pool.slice(), index: idx });
  }

  function syncDetailLike(item) {
    var btn = byId("detailLike");
    if (!btn) return;
    var liked = Store.isLiked ? Store.isLiked(item.id) : false;
    btn.classList.toggle("is-liked", liked);
    btn.setAttribute("aria-pressed", liked ? "true" : "false");
    var base = statsRaw(item).likes;
    var count = byId("detailLikeCount");
    if (count) {
      if (window.WalloraEffects) WalloraEffects.countUp(count, base + (liked ? 1 : 0), { format: fmtNum, duration: 450 });
      else count.textContent = fmtNum(base + (liked ? 1 : 0));
    }
  }

  function renderDetail() {
    var entry = stack[stack.length - 1];
    if (entry && entry.view === "detail" && entry.opts && entry.opts.list) {
      detailList = entry.opts.list;
      detailIndex = entry.opts.index || 0;
    }
    var item = detailList[detailIndex];
    if (!item) return;
    var img = byId("detailImg");
    var blur = byId("detailBlur");
    var src = hasThumbs(item) ? thumbUrl(item, 960, "jpg") : srcOf(item);
    if (img) {
      img.src = src;
      img.alt = item.title + " wallpaper";
      var m = metaOf(item);
      if (m) { img.width = m.w; img.height = m.h; } else { img.removeAttribute("width"); img.removeAttribute("height"); }
    }
    if (blur) blur.src = hasThumbs(item) ? thumbUrl(item, 480, "jpg") : srcOf(item);
    var title = byId("detailTitle");
    if (title) title.textContent = item.title;
    var catLabel = (categoryById[item.category] || {}).label || item.category;
    var cat = byId("detailCat");
    if (cat) cat.textContent = catLabel;
    var author = authorOf(item);
    var authorName = byId("detailAuthorName");
    if (authorName) authorName.textContent = author;
    var avatar = byId("detailAvatar");
    if (avatar) avatar.textContent = (author.charAt(0) || "W").toUpperCase();
    var st = statsFor(item);
    var stats = byId("detailStats");
    if (stats) stats.textContent = st.likes + " likes \u00b7 " + st.views + " views";
    var tags = byId("detailTags");
    if (tags) {
      var words = String(item.title).split(/\s+/).filter(function (x) { return x.length > 3; }).slice(0, 3);
      tags.innerHTML = [catLabel].concat(words).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
    }
    var counter = byId("detailCounter");
    if (counter) counter.textContent = (detailIndex + 1) + " / " + detailList.length;
    var specCat = byId("detailSpecCat");
    if (specCat) specCat.textContent = catLabel;
    var fmtEl = byId("detailFormat");
    if (fmtEl) fmtEl.textContent = extOf(item).toUpperCase();
    var resEl = byId("detailRes");
    if (resEl) resEl.textContent = resolutionOf(item);
    var licEl = byId("detailLicense");
    if (licEl) licEl.textContent = licenseOf(item);
    syncDetailLike(item);
    var follow = byId("detailFollow");
    if (follow) {
      var following = Store.isFollowing ? Store.isFollowing() : false;
      follow.textContent = following ? "Following" : "Follow";
      follow.setAttribute("aria-pressed", following ? "true" : "false");
    }
    var related = byId("detailRelated");
    if (related) {
      var rel = all.filter(function (w) { return w.category === item.category && w.id !== item.id; });
      if (rel.length < 4) rel = rel.concat(all.filter(function (w) { return w.category !== item.category && w.id !== item.id; }));
      rel = rel.slice(0, 6);
      related.innerHTML = rel.map(function (w) {
        return '<button type="button" data-rel="' + esc(w.id) + '" aria-label="Preview ' + esc(w.title) + '">' +
          '<img src="' + esc(imageUrl(w, 480)) + '" alt="" loading="lazy" decoding="async"></button>';
      }).join("");
    }
  }

  function stepDetail(delta) {
    if (!detailList.length) return;
    detailIndex = (detailIndex + delta + detailList.length) % detailList.length;
    var entry = stack[stack.length - 1];
    if (entry && entry.opts) { entry.opts.list = detailList; entry.opts.index = detailIndex; }
    renderDetail();
  }

  /* ---------- auth gate ---------- */
  var authGate = byId("authGate");
  var pendingDownload = null;
  var GATE_KEY = "wallora-gate-at";
  var GATE_EVERY = 12 * 60 * 1000;
  var gateMemoryAt = 0;
  function gateShownAt() {
    try { var stored = Number(sessionStorage.getItem(GATE_KEY)) || 0; if (stored) return stored; } catch (e) { /* ignore */ }
    return gateMemoryAt;
  }
  function markGate() {
    gateMemoryAt = Date.now();
    try { sessionStorage.setItem(GATE_KEY, String(gateMemoryAt)); } catch (e) { /* ignore */ }
  }
  function openSheet(el) { if (el) el.hidden = false; }
  function closeSheet(el) { if (el) el.hidden = true; }
  function openAuthGate(reason) {
    if (session) return;
    if (authGate && !authGate.hidden) return;
    var title = byId("authGateTitle");
    var text = byId("authGateText");
    if (title) title.textContent = reason === "timed" ? "Keep your favourites" : "Create a free account";
    if (text) {
      text.textContent = reason === "timed"
        ? "You're browsing as a guest. Create a free Wallora account to save wallpapers, like pins and upload your own."
        : "You need a free Wallora account to save this wallpaper.";
    }
    markGate();
    openSheet(authGate);
  }
  function maybeTimedGate() {
    if (session || document.hidden) return;
    if (document.body.classList.contains("intro-locked")) return;
    if (document.querySelector(".sheet-backdrop:not([hidden])")) return;
    var shownAt = gateShownAt();
    if (!shownAt) { markGate(); return; }
    if (Date.now() - shownAt < GATE_EVERY) return;
    openAuthGate("timed");
  }
  setTimeout(maybeTimedGate, 8000);
  setInterval(maybeTimedGate, 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) maybeTimedGate(); });

  function performDownload(item) {
    var a = document.createElement("a");
    a.href = srcOf(item);
    a.download = downloadName(item);
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast("Saving " + item.title + "\u2026");
  }
  function requestDownload(id) {
    var item = itemById[id];
    if (!item) return;
    if (!session) { pendingDownload = id; openAuthGate("download"); return; }
    performDownload(item);
  }

  /* ---------- profile / auth ---------- */
  var authMode = "login";
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var passwordRe = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

  function setInvalid(input, message) {
    if (!input) return;
    var field = input.closest(".field");
    if (!field) return;
    field.classList.toggle("invalid", Boolean(message));
    var err = field.querySelector(".error-text");
    if (err && message) err.textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }
  function showNote(id, html) {
    var note = byId(id);
    if (!note) return;
    if (html === null) { note.classList.remove("show"); note.innerHTML = ""; return; }
    note.innerHTML = html;
    note.classList.add("show");
  }
  function showAuthPane(target) {
    var loginPane = byId("loginPane");
    var signupPane = byId("signupPane");
    var resetPane = byId("resetPane");
    if (!loginPane && !signupPane && !resetPane) return;
    if (target === "signup") authMode = "signup";
    else if (target === "login") authMode = "login";
    if (loginPane) loginPane.hidden = target !== "login";
    if (signupPane) signupPane.hidden = target !== "signup";
    if (resetPane) resetPane.hidden = target !== "reset";
    if (target === "reset") {
      var loginEmail = byId("loginEmail");
      var resetEmail = byId("resetEmail");
      if (resetEmail && loginEmail && loginEmail.value) resetEmail.value = loginEmail.value.trim().toLowerCase();
    }
    var seg = byId("authSeg");
    if (seg) seg.querySelectorAll("[data-auth-mode]").forEach(function (b) {
      var on = b.dataset.authMode === authMode && target !== "reset";
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function authHTML() {
    return (
      '<div class="auth-lead"><h2>Your wall, your story</h2><p>Log in or create a free account to save wallpapers and upload your own.</p></div>' +
      '<div class="auth-card">' +
      '<div class="seg" id="authSeg" role="tablist" aria-label="Account">' +
      '<button type="button" data-auth-mode="login" class="' + (authMode === "login" ? "active" : "") + '" role="tab" aria-selected="' + (authMode === "login") + '">Log in</button>' +
      '<button type="button" data-auth-mode="signup" class="' + (authMode === "signup" ? "active" : "") + '" role="tab" aria-selected="' + (authMode === "signup") + '">Create account</button>' +
      "</div>" +

      '<div id="loginPane"' + (authMode === "login" ? "" : " hidden") + ">" +
      '<p class="form-note" id="loginNote" role="status"></p>' +
      '<form id="loginForm" novalidate>' +
      '<div class="field"><label for="loginEmail">Email</label><input id="loginEmail" type="email" placeholder="you@example.com" autocomplete="email" required><p class="error-text">Please enter a valid email address.</p></div>' +
      '<div class="field"><label for="loginPassword">Password</label><div class="password-wrap"><input id="loginPassword" type="password" placeholder="Your password" autocomplete="current-password" required><button type="button" data-show="loginPassword">Show</button></div><p class="error-text">Please enter your password.</p></div>' +
      '<div class="form-links"><button type="button" data-auth-jump="reset">Forgot password?</button></div>' +
      '<button class="btn btn-full" type="submit">Log in</button>' +
      "</form></div>" +

      '<div id="signupPane"' + (authMode === "signup" ? "" : " hidden") + ">" +
      '<p class="form-note" id="signupNote" role="status"></p>' +
      '<form id="signupForm" novalidate>' +
      '<div class="field"><label for="signupName">Name</label><input id="signupName" type="text" placeholder="Your name" autocomplete="name" required><p class="error-text">Please enter your name.</p></div>' +
      '<div class="field"><label for="signupUsername">Username</label><input id="signupUsername" type="text" placeholder="e.g. manav_walls" autocomplete="username" required><p class="error-text">Use 3\u201320 letters, numbers or underscores.</p></div>' +
      '<div class="field"><label for="signupEmail">Email</label><input id="signupEmail" type="email" placeholder="you@example.com" autocomplete="email" required><p class="error-text">Please enter a valid email address.</p></div>' +
      '<div class="field"><label for="signupPassword">Password</label><div class="password-wrap"><input id="signupPassword" type="password" placeholder="8+ chars, upper, lower, number, symbol" autocomplete="new-password" required><button type="button" data-show="signupPassword">Show</button></div><p class="error-text">At least 8 characters with upper, lower, number and symbol.</p></div>' +
      '<div class="strength" id="passwordStrength"><div class="strength-bar"><span></span></div><p></p></div>' +
      '<div class="field"><label for="signupConfirm">Confirm password</label><div class="password-wrap"><input id="signupConfirm" type="password" placeholder="Repeat your password" autocomplete="new-password" required><button type="button" data-show="signupConfirm">Show</button></div><p class="error-text">Passwords do not match.</p></div>' +
      '<button class="btn btn-full" type="submit">Create account</button>' +
      "</form></div>" +

      '<div id="resetPane" hidden>' +
      '<p class="form-note" id="resetNote" role="status"></p>' +
      '<form id="resetForm" novalidate>' +
      '<div class="field"><label for="resetEmail">Email</label><input id="resetEmail" type="email" placeholder="The email you signed up with" autocomplete="email" required></div>' +
      '<div class="field"><label for="resetPassword">New password</label><div class="password-wrap"><input id="resetPassword" type="password" placeholder="New password" autocomplete="new-password" required><button type="button" data-show="resetPassword">Show</button></div></div>' +
      '<button class="btn btn-full" type="submit">Update password</button>' +
      '<div class="form-links" style="justify-content:center;margin-top:10px"><button type="button" data-auth-jump="login">Back to log in</button></div>' +
      "</form></div>" +

      '<p class="auth-demo-note">Demo only \u2014 accounts live in this browser (localStorage), not on a server.</p>' +
      "</div>"
    );
  }

  function bondAuth() {
    /* password strength */
    var signupPass = byId("signupPassword");
    var strength = byId("passwordStrength");
    if (signupPass && strength) {
      signupPass.addEventListener("input", function () {
        var value = signupPass.value;
        strength.classList.toggle("show", value.length > 0);
        var score = 0;
        if (value.length >= 8) score++;
        if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
        if (/\d/.test(value)) score++;
        if (/[^A-Za-z0-9]/.test(value)) score++;
        if (value.length >= 12) score++;
        var bar = strength.querySelector("span");
        var label = strength.querySelector("p");
        if (bar) {
          bar.style.width = Math.min(100, score * 20) + "%";
          bar.style.background = score <= 2 ? "#e60023" : score === 3 ? "#f59e0b" : "#16a34a";
        }
        if (label) label.textContent = score <= 2 ? "Weak \u2014 add upper, lower, number and a symbol" : score === 3 ? "Okay \u2014 a bit longer would be stronger" : "Strong password";
      });
    }

    var loginForm = byId("loginForm");
    if (loginForm) loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = byId("loginEmail");
      var pass = byId("loginPassword");
      var address = email.value.trim().toLowerCase();
      var valid = true;
      setInvalid(email, emailRe.test(address) ? "" : "Please enter a valid email address.");
      if (!emailRe.test(address)) valid = false;
      setInvalid(pass, pass.value ? "" : "Please enter your password.");
      if (!pass.value) valid = false;
      if (!valid) return;
      var user = Store.getUsers().find(function (u) { return u.email === address; });
      if (!user) {
        showNote("loginNote", "No account for <strong>" + esc(address) + "</strong> on this device. " +
          '<button type="button" class="text-btn" data-auth-jump="signup">Create one</button> instead.');
        return;
      }
      if (user.password !== pass.value) {
        showNote("loginNote", "Incorrect password for this demo account. " +
          '<button type="button" class="text-btn" data-auth-jump="reset">Reset it</button> if you forgot it.');
        return;
      }
      showNote("loginNote", null);
      Store.setSession(user);
      afterAuth("Welcome back, " + String(user.name || "").split(" ")[0] + ".");
    });

    var signupForm = byId("signupForm");
    if (signupForm) signupForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = byId("signupName");
      var username = byId("signupUsername");
      var email = byId("signupEmail");
      var pass = byId("signupPassword");
      var confirm = byId("signupConfirm");
      var ok = true;
      function check(input, valid, msg) { setInvalid(input, valid ? "" : msg); if (!valid) ok = false; }
      check(name, name.value.trim().length >= 2, "Please enter your name.");
      check(username, /^[A-Za-z0-9_]{3,20}$/.test(username.value.trim()), "Use 3\u201320 letters, numbers or underscores.");
      check(email, emailRe.test(email.value.trim().toLowerCase()), "Please enter a valid email address.");
      check(pass, passwordRe.test(pass.value), "At least 8 characters with upper, lower, number and symbol.");
      check(confirm, confirm.value !== "" && confirm.value === pass.value, "Passwords do not match.");
      if (!ok) return;
      var users = Store.getUsers();
      if (users.some(function (u) { return u.email === email.value.trim().toLowerCase(); })) {
        setInvalid(email, "An account with this email already exists on this device. Try logging in.");
        return;
      }
      if (users.some(function (u) { return (u.username || "").toLowerCase() === username.value.trim().toLowerCase(); })) {
        setInvalid(username, "That username is taken on this device. Try another.");
        return;
      }
      var user = {
        name: name.value.trim(), username: username.value.trim(),
        email: email.value.trim().toLowerCase(), password: pass.value
      };
      users.push(user);
      Store.saveUsers(users);
      Store.setSession(user);
      afterAuth("Welcome to Wallora, " + user.name.split(" ")[0] + ".");
    });

    var resetForm = byId("resetForm");
    if (resetForm) resetForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = byId("resetEmail");
      var pass = byId("resetPassword");
      var address = email.value.trim().toLowerCase();
      if (!emailRe.test(address)) { showNote("resetNote", "Enter the email you signed up with."); return; }
      if (!passwordRe.test(pass.value)) { showNote("resetNote", "New password needs 8+ characters with upper, lower, number and symbol."); return; }
      var users = Store.getUsers();
      var user = users.find(function (u) { return u.email === address; });
      if (!user) { showNote("resetNote", "No account for that email on this device."); return; }
      user.password = pass.value;
      Store.saveUsers(users);
      showNote("resetNote", "Password updated. You can log in now.");
      pass.value = "";
    });
  }

  function afterAuth(message) {
    refreshSession();
    authMode = "login";
    renderProfile();
    renderSaved();
    toast(message);
    if (pendingDownload) {
      var item = itemById[pendingDownload];
      pendingDownload = null;
      if (item) setTimeout(function () { performDownload(item); }, 350);
    }
  }

  function accountHTML() {
    var liked = likedItems();
    var name = session.name || "Wallora member";
    var initial = String(name).trim().charAt(0).toUpperCase() || "W";
    var uploadsHTML = uploads.length
      ? '<div class="mini-masonry" data-list="uploads" id="myUploadsGrid"></div>'
      : '<p class="empty">Nothing uploaded yet \u2014 add your first wallpaper.</p>';
    var likedHTML = liked.length
      ? '<div class="mini-masonry" data-list="liked" id="myLikesGrid"></div>'
      : '<p class="empty">Nothing liked yet \u2014 tap the heart in any wallpaper preview.</p>';
    return (
      '<div class="profile-hero">' +
      '<div class="profile-id"><span class="profile-avatar" aria-hidden="true">' + esc(initial) + "</span>" +
      "<div><p class=\"profile-name\">" + esc(name) + "</p>" +
      (session.username ? '<p class="profile-handle">@' + esc(session.username) + "</p>" : "") +
      '<p class="profile-email">' + esc(session.email || "") + "</p></div></div>" +
      '<div class="profile-stats">' +
      '<div class="profile-stat"><strong>' + liked.length + "</strong><span>Likes</span></div>" +
      '<div class="profile-stat"><strong>' + uploads.length + "</strong><span>Uploads</span></div>" +
      '<div class="profile-stat"><strong>' + categories.length + "</strong><span>Categories</span></div>" +
      "</div>" +
      '<div class="profile-actions">' +
      '<button type="button" class="btn" id="profileUploadBtn">Upload wallpaper</button>' +
      '<button type="button" class="btn-ghost" id="profileInstallBtn">Install app</button>' +
      "</div></div>" +

      '<div class="profile-section"><div class="profile-section-head"><h2>My uploads</h2><span>' + uploads.length + " saved</span></div>" +
      uploadsHTML + "</div>" +

      '<div class="profile-section"><div class="profile-section-head"><h2>Liked wallpapers</h2><span>' + liked.length + " liked</span></div>" +
      likedHTML + "</div>" +

      '<div class="profile-section"><div class="menu-list">' +
      '<button type="button" class="menu-row" data-info="about"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5M12 8h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>About Wallora<span class="menu-chev">\u203a</span></button>' +
      '<button type="button" class="menu-row" data-info="credits"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v18M7 7.5H5.5A2.5 2.5 0 0 0 3 10v1a3 3 0 0 0 3 3h1M17 7.5h1.5A2.5 2.5 0 0 1 21 10v1a3 3 0 0 1-3 3h-1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="7" r="4" stroke="currentColor" stroke-width="1.8"/><path d="m8.5 20 2-6h3l2 6" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>Credits<span class="menu-chev">\u203a</span></button>' +
      '<button type="button" class="menu-row" data-info="install"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v7m0 0 2.5-2.5M12 14l-2.5-2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Install app<span class="menu-chev">\u203a</span></button>' +
      '<button type="button" class="menu-row danger" id="logoutRow"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 12H3m0 0 3.5-3.5M3 12l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Log out</button>' +
      "</div></div>"
    );
  }

  function bondAccount() {
    var uploadBtn = byId("profileUploadBtn");
    if (uploadBtn) uploadBtn.addEventListener("click", function () { pushView("upload"); });
    var installBtn = byId("profileInstallBtn");
    if (installBtn) installBtn.addEventListener("click", promptInstall);
    var logout = byId("logoutRow");
    if (logout) logout.addEventListener("click", function () {
      Store.clearSession();
      refreshSession();
      renderProfile();
      renderSaved();
      toast("Logged out.");
    });
    var myUploads = byId("myUploadsGrid");
    if (myUploads) {
      myUploads.innerHTML = uploads.map(function (w) {
        return '<div class="my-upload"><div class="pin-media">' +
          '<button type="button" class="pin-open" data-open="' + esc(w.id) + '" aria-label="Preview ' + esc(w.title) + '">' + pictureHTML(w) + "</button>" +
          '<button type="button" class="my-upload-edit" data-edit-upload="' + esc(String(w.id).split("/")[1]) + '">Edit</button>' +
          "</div></div>";
      }).join("");
      lists.uploads = uploads;
    }
    var myLikes = byId("myLikesGrid");
    if (myLikes) renderPins(myLikes, likedItems());
  }

  function renderProfile() {
    var wrap = byId("profileContent");
    if (!wrap) return;
    if (!session) {
      wrap.innerHTML = authHTML();
      bondAuth();
    } else {
      wrap.innerHTML = accountHTML();
      bondAccount();
      if (window.WalloraEffects) {
        wrap.querySelectorAll(".profile-stat strong").forEach(function (el) {
          WalloraEffects.countUp(el, parseInt(el.textContent, 10) || 0, { from: 0, duration: 600 });
        });
      }
    }
  }

  /* ---------- info sheet ---------- */
  function openInfo(kind) {
    var title = byId("infoSheetTitle");
    var body = byId("infoBody");
    if (!title || !body) return;
    if (kind === "about") {
      title.textContent = "About Wallora";
      body.innerHTML =
        "<p><strong>Wallora</strong> \u2014 your wall, your story. A hand-picked collection of " + all.length +
        " wallpapers across " + categories.length + " categories, curated by Manav Tyagi.</p>" +
        "<p>This app is the mobile face of the Wallora website: the same collection, the same LightTunnel opening, rebuilt around app navigation.</p>" +
        "<p>Preview any wallpaper for free. A free account lets you save wallpapers, keep your likes and upload your own art.</p>";
    } else if (kind === "credits") {
      title.textContent = "Credits";
      body.innerHTML =
        "<ul><li><strong>Wallpapers</strong> \u2014 the Wallora collection, curated by Manav Tyagi.</li>" +
        "<li><strong>Type</strong> \u2014 Instrument Serif and Inter (Google Fonts).</li>" +
        "<li><strong>Backdrop</strong> \u2014 LightTunnel, a React Bits piece ported to vanilla WebGL2 for Wallora.</li>" +
        "<li><strong>Build</strong> \u2014 vanilla HTML, CSS and JavaScript. No framework, no server.</li>" +
        "<li><strong>Storage</strong> \u2014 accounts and likes in localStorage; uploads in IndexedDB, on this device only.</li></ul>";
    } else {
      title.textContent = "Install Wallora";
      body.innerHTML =
        "<p><strong>On iPhone / iPad:</strong> open this app in Safari, tap Share, then <em>Add to Home Screen</em>.</p>" +
        "<p><strong>On Android:</strong> open it in Chrome and choose <em>Install app</em> from the menu \u2014 or use the install button when it appears.</p>" +
        "<p>Installed, Wallora opens full screen with its own icon, like a native app.</p>";
    }
    openSheet(byId("infoSheet"));
  }

  /* ---------- uploads ---------- */
  var installPrompt = null;
  function promptInstall() {
    if (!installPrompt) { openInfo("install"); return; }
    installPrompt.prompt();
    installPrompt.userChoice.then(function () { installPrompt = null; });
  }

  function loadUploads() {
    if (!Store.listUploads) return Promise.resolve();
    return Store.migrateLegacyUploads()
      .then(function () { return Store.listUploads(); })
      .then(function (records) {
        uploadRecords = records || [];
        uploads.forEach(function (u) { if (/^blob:/.test(String(u.src))) URL.revokeObjectURL(u.src); });
        uploads = uploadRecords.map(function (u) {
          var src = u.blob ? URL.createObjectURL(u.blob) : u.src;
          return {
            id: "upload/" + u.id, title: u.title, category: u.category, src: src,
            ext: u.ext || "png", uploaded: true, bytes: u.bytes || 0, createdAt: u.createdAt || 0
          };
        });
        rebuild();
        stack.forEach(function (en) {
          if (en.opts && en.opts.list) {
            en.opts.list = en.opts.list.map(function (w) { return itemById[w.id]; }).filter(Boolean);
          }
        });
        detailList = detailList.map(function (w) { return itemById[w.id]; }).filter(Boolean);
        var counts = document.querySelectorAll("[data-count]");
        counts.forEach(function (el) {
          if (el.getAttribute("data-count") === "wallpapers") el.textContent = all.length;
        });
        renderCurrent(main ? main.scrollTop : 0);
      })
      .catch(function () { /* uploads are optional */ });
  }

  function updateStorageMeter() {
    var head = byId("uploadStorageHead");
    var bar = byId("uploadStorageBar");
    var detail = byId("uploadStorageDetail");
    if (!Store.estimate) return;
    Store.estimate().then(function (e) {
      var pct = e.quota ? Math.min(100, (e.usage / e.quota) * 100) : 0;
      if (bar) bar.style.width = pct + "%";
      if (head) head.textContent = fmtBytes(e.usage);
      if (detail) detail.textContent = e.quota
        ? fmtBytes(e.usage) + " used of about " + fmtBytes(e.quota) + " available in this browser."
        : "Stored in this browser only.";
    });
  }

  function renderUpload() {
    updateStorageMeter();
    var select = byId("uploadCategory");
    if (select && !select.options.length) {
      select.innerHTML = categories.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.label) + "</option>"; }).join("");
    }
  }

  function openEditSheet(uploadId) {
    var rec = uploadRecords.find(function (r) { return String(r.id) === String(uploadId); });
    if (!rec) return;
    byId("editId").value = rec.id;
    byId("editTitle").value = rec.title || "";
    var select = byId("editCategory");
    if (select) {
      if (!select.options.length) {
        select.innerHTML = categories.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.label) + "</option>"; }).join("");
      }
      select.value = rec.category;
    }
    var del = byId("editDelete");
    if (del) { del.dataset.armed = ""; del.textContent = "Delete"; }
    openSheet(byId("editSheet"));
  }

  /* ---------- boot ---------- */
  function initIntro() {
    var intro = byId("intro");
    if (!intro) return;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var header = byId("appHeader");
    var tabbar = byId("appTabbar");
    var deepLink = params.get("wallpaper") && itemById[params.get("wallpaper")] ? params.get("wallpaper") : null;
    function setInert(value) {
      [header, main, tabbar].forEach(function (el) {
        if (!el) return;
        if (value) el.setAttribute("inert", ""); else el.removeAttribute("inert");
      });
    }
    if (reduced) {
      intro.remove();
      document.body.classList.remove("intro-locked");
      if (deepLink) openDetail(deepLink, null);
      return;
    }
    var done = false;
    var autoTimer = null;
    var hideTimer = null;
    function finish() {
      intro.classList.add("intro-gone");
      document.body.classList.remove("intro-locked", "intro-leaving");
      document.body.classList.add("intro-reveal");
      setInert(false);
      if (main) main.focus({ preventScroll: true });
      if (window.WalloraEffects) {
        var currentH1 = document.querySelector('.app-view:not([hidden]) h1');
        if (currentH1) WalloraEffects.blurText(currentH1);
      }
      setTimeout(function () { document.body.classList.remove("intro-reveal"); }, 900);
      if (deepLink && itemById[deepLink]) { var id = deepLink; deepLink = null; openDetail(id, null); }
    }
    function dismiss() {
      if (done) return;
      done = true;
      clearTimeout(autoTimer);
      intro.classList.add("intro-hide");
      document.body.classList.add("intro-leaving");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(finish, 1000);
    }
    setInert(true);
    intro.classList.add("intro-ready");
    intro.focus({ preventScroll: true });
    autoTimer = setTimeout(dismiss, 2800);
    intro.addEventListener("click", dismiss);
    window.addEventListener("wheel", dismiss, { passive: true, once: true });
    window.addEventListener("touchstart", dismiss, { passive: true, once: true });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar" || e.key === "ArrowDown" || e.key === "Escape") dismiss();
    });
  }

  function tickClock() {
    var el = byId("statusClock");
    if (!el) return;
    /* iOS status-bar style: 12-hour, no leading zero, no AM/PM.
       Locale formatting renders midnight as "0:00", so format by hand. */
    var now = new Date();
    var h = now.getHours() % 12 || 12;
    var m = String(now.getMinutes()).padStart(2, "0");
    el.textContent = h + ":" + m;
  }

  function initEvents() {
    var headerSearch = byId("headerSearchBtn");
    if (headerSearch) headerSearch.addEventListener("click", function () {
      switchTab("search");
      var input = byId("searchInput");
      if (input) setTimeout(function () { input.focus(); }, 320);
    });
    var homeSearch = byId("homeSearchBtn");
    if (homeSearch) homeSearch.addEventListener("click", function () {
      switchTab("search");
      var input = byId("searchInput");
      if (input) setTimeout(function () { input.focus(); }, 320);
    });
    var headerProfile = byId("headerProfileBtn");
    if (headerProfile) headerProfile.addEventListener("click", function () { switchTab("profile"); });

    var orientation = byId("filterOrientation");
    if (orientation) orientation.addEventListener("change", function () {
      feedState.orientation = orientation.value;
      applyFeedFilter();
    });
    var sort = byId("filterSort");
    if (sort) sort.addEventListener("change", function () {
      feedState.sort = sort.value;
      applyFeedFilter();
    });
    var shuffle = byId("shuffleBtn");
    if (shuffle) shuffle.addEventListener("click", function () {
      feedState.sort = "random";
      if (sort) sort.value = "random";
      applyFeedFilter();
      toast("Shuffled.");
    });
    var clear = byId("clearFilters");
    if (clear) clear.addEventListener("click", function () {
      feedState = { category: "", query: "", orientation: "", sort: "featured" };
      if (orientation) orientation.value = "";
      if (sort) sort.value = "featured";
      renderHome();
    });

    var searchForm = byId("searchForm");
    if (searchForm) searchForm.addEventListener("submit", function (e) { e.preventDefault(); });
    var searchInput = byId("searchInput");
    if (searchInput) searchInput.addEventListener("input", debounce(function () {
      searchQuery = searchInput.value;
      renderSearchResults();
    }, 150));
    var searchClear = byId("searchClear");
    if (searchClear) searchClear.addEventListener("click", function () {
      searchQuery = "";
      if (searchInput) { searchInput.value = ""; searchInput.focus(); }
      renderSearchResults();
    });

    /* Detail controls */
    var detailBack = byId("detailBack");
    if (detailBack) detailBack.addEventListener("click", goBack);
    var detailPrev = byId("detailPrev");
    if (detailPrev) detailPrev.addEventListener("click", function () { stepDetail(-1); });
    var detailNext = byId("detailNext");
    if (detailNext) detailNext.addEventListener("click", function () { stepDetail(1); });
    var detailLike = byId("detailLike");
    if (detailLike) detailLike.addEventListener("click", function () {
      var item = detailList[detailIndex];
      if (!item || !Store.toggleLike) return;
      Store.toggleLike(item.id);
      syncDetailLike(item);
      if (window.WalloraEffects) WalloraEffects.pulseLike(detailLike);
    });
    var detailFollow = byId("detailFollow");
    if (detailFollow) detailFollow.addEventListener("click", function () {
      var now = detailFollow.getAttribute("aria-pressed") !== "true";
      if (Store.setFollowing) Store.setFollowing(now);
      detailFollow.textContent = now ? "Following" : "Follow";
      detailFollow.setAttribute("aria-pressed", now ? "true" : "false");
    });
    var detailDownload = byId("detailDownload");
    if (detailDownload) detailDownload.addEventListener("click", function () {
      var item = detailList[detailIndex];
      if (item) requestDownload(item.id);
    });
    var detailShare = byId("detailShare");
    if (detailShare) detailShare.addEventListener("click", function () {
      var item = detailList[detailIndex];
      if (!item) return;
      var url = new URL(location.href);
      url.search = "";
      url.hash = "";
      url.searchParams.set("wallpaper", item.id);
      if (navigator.share) {
        navigator.share({ title: item.title + " \u2014 Wallora", url: url.toString() }).catch(function () { /* cancelled */ });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url.toString()).then(function () { toast("Link copied \u2014 share this wallpaper."); })
          .catch(function () { toast(url.toString()); });
      } else toast(url.toString());
    });

    /* Swipe the detail preview */
    var media = byId("detailMedia");
    if (media) {
      var touchX = null, touchY = null;
      media.addEventListener("touchstart", function (e) {
        touchX = e.changedTouches[0].clientX;
        touchY = e.changedTouches[0].clientY;
      }, { passive: true });
      media.addEventListener("touchend", function (e) {
        if (touchX === null) return;
        var dx = e.changedTouches[0].clientX - touchX;
        var dy = e.changedTouches[0].clientY - touchY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) stepDetail(dx < 0 ? 1 : -1);
        touchX = touchY = null;
      }, { passive: true });
    }

    var uploadBack = byId("uploadBack");
    if (uploadBack) uploadBack.addEventListener("click", goBack);

    /* Upload form */
    var uploadFile = byId("uploadFile");
    var uploadPreview = byId("uploadPreview");
    var uploadFileName = byId("uploadFileName");
    if (uploadFile) uploadFile.addEventListener("change", function () {
      var file = uploadFile.files && uploadFile.files[0];
      if (uploadFileName) uploadFileName.textContent = file ? file.name : "No file chosen";
      if (uploadPreview) {
        if (file) {
          uploadPreview.src = URL.createObjectURL(file);
          uploadPreview.hidden = false;
        } else {
          uploadPreview.hidden = true;
          uploadPreview.removeAttribute("src");
        }
      }
    });
    var uploadForm = byId("uploadForm");
    if (uploadForm) uploadForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var title = byId("uploadTitleInput");
      var category = byId("uploadCategory");
      var file = uploadFile && uploadFile.files && uploadFile.files[0];
      var error = byId("uploadError");
      var success = byId("uploadSuccess");
      function fail(msg) { if (error) { error.textContent = msg; error.classList.add("show"); } }
      if (error) error.classList.remove("show");
      if (success) success.classList.remove("show");
      if (!session) { fail("Log in first to upload a wallpaper."); return; }
      if (!title.value.trim()) { fail("Give your wallpaper a title."); return; }
      if (!file) { fail("Choose an image file."); return; }
      if (!/^image\//.test(file.type)) { fail("That file is not an image."); return; }
      var ext = (file.name.match(/\.([a-z0-9]+)$/i) || [])[1] || "png";
      var record = {
        id: String(Date.now()), title: title.value.trim(), category: category.value,
        blob: file, ext: ext.toLowerCase(), bytes: file.size, createdAt: Date.now()
      };
      Store.addUpload(record).then(function () {
        uploadForm.reset();
        if (uploadPreview) { uploadPreview.hidden = true; uploadPreview.removeAttribute("src"); }
        if (uploadFileName) uploadFileName.textContent = "No file chosen";
        if (success) { success.textContent = "Wallpaper published to your collection."; success.classList.add("show"); }
        return loadUploads();
      }).then(function () {
        toast("Wallpaper published.");
        switchTab("profile");
      }).catch(function () { fail("Could not save the image in this browser. Try a smaller file."); });
    });

    /* Edit upload sheet */
    var editClose = byId("editClose");
    if (editClose) editClose.addEventListener("click", function () { closeSheet(byId("editSheet")); });
    var editForm = byId("editForm");
    if (editForm) editForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = byId("editId").value;
      var rec = uploadRecords.find(function (r) { return String(r.id) === String(id); });
      if (!rec) return;
      rec.title = byId("editTitle").value.trim() || rec.title;
      rec.category = byId("editCategory").value;
      Store.updateUpload(rec).then(function () {
        closeSheet(byId("editSheet"));
        toast("Upload updated.");
        return loadUploads();
      });
    });
    var editDelete = byId("editDelete");
    if (editDelete) editDelete.addEventListener("click", function () {
      var id = byId("editId").value;
      if (editDelete.dataset.armed !== "1") {
        editDelete.dataset.armed = "1";
        editDelete.textContent = "Tap again to delete";
        setTimeout(function () { editDelete.dataset.armed = ""; editDelete.textContent = "Delete"; }, 3200);
        return;
      }
      Store.removeUpload(id).then(function () {
        closeSheet(byId("editSheet"));
        toast("Upload deleted.");
        return loadUploads();
      });
    });

    var infoClose = byId("infoClose");
    if (infoClose) infoClose.addEventListener("click", function () { closeSheet(byId("infoSheet")); });

    /* Auth gate */
    var gateLogin = byId("authGateLogin");
    if (gateLogin) gateLogin.addEventListener("click", function () {
      closeSheet(authGate); authMode = "login"; switchTab("profile");
    });
    var gateSignup = byId("authGateSignup");
    if (gateSignup) gateSignup.addEventListener("click", function () {
      closeSheet(authGate); authMode = "signup"; switchTab("profile");
    });
    var gateGuest = byId("authGateGuest");
    if (gateGuest) gateGuest.addEventListener("click", function () {
      pendingDownload = null;
      closeSheet(authGate);
    });

    /* Sheet backdrops */
    document.querySelectorAll(".sheet-backdrop").forEach(function (backdrop) {
      backdrop.addEventListener("click", function (e) {
        if (e.target === backdrop) {
          backdrop.hidden = true;
          if (backdrop === authGate) pendingDownload = null;
        }
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      document.querySelectorAll(".sheet-backdrop:not([hidden])").forEach(function (b) { b.hidden = true; });
    });

    /* PWA */
    if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () { /* offline is optional */ });
      });
    }
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      installPrompt = e;
    });
    window.addEventListener("appinstalled", function () { installPrompt = null; });
    window.addEventListener("offline", function () { toast("You're offline \u2014 the app shell still works."); });
  }

  function boot() {
    refreshSession();
    renderCurrent(0);
    initEvents();
    initIntro();
    tickClock();
    setInterval(tickClock, 30000);
    loadUploads();
  }

  boot();
})();
