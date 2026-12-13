// Makes the "domain" column clickable by wrapping each cell's text in a link
// to https://<domain>. Runs on every table draw so it survives sorting,
// filtering, and pagination.
(function () {
  var style = document.createElement('style');
  style.textContent = [
    'html, body { overflow-x: hidden; }',
    '.dataTables_wrapper { width: 100%; }',
    // DataTables sets px widths on scroll-head from content; clamp so mobile can't overflow.
    'main.csvtotable { max-width: 100%; box-sizing: border-box; }',
    'div.dt-scroll-headInner, div.dt-scroll-headInner table { width: 100% !important; }',
    'table.dataTable { table-layout: fixed; width: 100% !important; }',
    'table.dataTable td, table.dataTable th { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    'table.dataTable td:first-child { width: 25%; }',
    '@media (max-width: 767px) { table.dataTable td:first-child { width: 40%; } }',
    'table.dataTable td a { color: var(--ct-accent); text-decoration: none; }',
    'table.dataTable td a:hover { text-decoration: underline; }',
    '.csvtotable-title-link { display: inline-flex; align-items: center; gap: .5rem; color: var(--ct-accent); text-decoration: none; }',
    '.si-logo { width: 22px; height: 22px; flex: none; }',
    'table.dataTable td a.si-profile { display: inline-flex; vertical-align: -1px; margin-right: .35rem; color: var(--ct-muted); }',
    'table.dataTable td a.si-profile:hover { color: var(--ct-accent); }',
    'table.dataTable tbody tr.si-has-profile { cursor: pointer; }',
    // Faint dash for missing values (pseudo-element: not searchable, not copied).
    'table.dataTable tbody td:empty::after { content: "\\2014"; color: var(--ct-muted); opacity: .5; }',
    'table.dataTable tbody tr.si-has-profile:hover > td { background: var(--ct-hover); }',
    '.csvtotable-title-link:hover { text-decoration: underline; }',
    '.si-navbar { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; height: 3.25rem; background: var(--ct-paper); border-bottom: 1px solid var(--ct-rule); box-shadow: 0 1px 4px rgba(0,0,0,.06); }',
    '.si-navbar .csvtotable-title { margin: 0; font-size: 1.2rem; line-height: 1; letter-spacing: -.01em; }',
    '.si-navbar .si-actions { gap: 1.75rem; }',
    '.si-navbar .si-actions a { display: inline-flex; align-items: center; gap: .4rem; font-size: .9rem; text-decoration: none; color: var(--ct-ink); opacity: .8; }',
    '.si-navbar .si-actions a:hover { opacity: 1; color: var(--ct-accent); }',
    '.si-navbar .si-actions a.si-btn { color: var(--ct-accent); opacity: 1; font-weight: 600; }',
    '.si-tagline { margin: 0 0 .75rem; }',
    // Pages filter: match the other tfoot filter inputs; menu overlays instead of growing the row.
    '.si-pages-filter { display: block; position: relative; width: 100%; max-width: 20rem; }',
    '.si-pages-filter summary { list-style: none; cursor: pointer; background: var(--ct-hover); color: var(--ct-muted); font-size: var(--ct-text-xs); border: 1px solid transparent; border-radius: 5px; padding: .28rem .35rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.si-pages-filter summary::-webkit-details-marker { display: none; }',
    '.si-pages-filter summary::after { content: "\\25BE"; float: right; }',
    '.si-pages-filter summary:hover { border-color: var(--ct-rule-strong); }',
    '.si-pages-filter.si-active summary { color: inherit; }',
    '.si-pages-filter > div { position: absolute; z-index: 20; left: 0; min-width: 100%; box-sizing: border-box; background: var(--ct-paper) !important; font-size: var(--ct-text-xs); }',
    '.si-actions { display: flex; align-items: center; }',
    // Pages dropdown must escape the filter cell and scroll-foot clipping.
    'div.dt-scroll-foot, div.dt-scroll-foot th { overflow: visible !important; }',
    'div.dt-container table.dataTable tfoot .si-pages-filter input { width: auto; margin: 0; padding: 0; }',
    'main.csvtotable { padding-top: 1rem; }',
    // Admin-ish controls: theme follows OS, row count shown in tagline instead.
    '#csvtotable-theme, .dt-info { display: none !important; }',
    '.si-footer { margin: 2rem 0 1rem; font-size: .875rem; opacity: .75; }',
    '.si-footer a { color: inherit; }',
    'div.dts div.dt-scroll-body table { background-color: var(--ct-paper); }',
    'div.dt-container { background: var(--ct-paper); }',
    'table.dataTable tbody td { color: var(--ct-ink); }'
  ].join('\n');
  document.head.appendChild(style);
})();

(function () {
  var title = document.getElementById("csvtotable-title");
  if (title) {
    var link = document.createElement("a");
    link.href = "/";
    link.textContent = title.textContent;
    link.className = "csvtotable-title-link";
    title.textContent = "";
    title.appendChild(link);
    // Logo = the favicon from head.html, so the two never drift apart.
    var icon = document.querySelector('link[rel="icon"]');
    if (icon) {
      var logo = document.createElement("img");
      logo.src = icon.href;
      logo.alt = "";
      logo.className = "si-logo";
      link.prepend(logo);
    }
    // Full-width navbar above <main>: brand left, actions (from description.html) right.
    var nav = document.createElement("div");
    nav.className = "si-navbar";
    var main = title.closest("main") || document.body.firstElementChild;
    document.body.insertBefore(nav, main);
    nav.appendChild(title);
    var actions = document.querySelector(".si-actions");
    if (actions) nav.appendChild(actions);
    // Align bar content with the page content edges.
    nav.style.paddingInline = getComputedStyle(main).paddingLeft;
  }
})();

(function () {
  var table = CsvToTable.table;

  var profiles = new Set();
  var profileOrder = function () {};
  var PROFILE_ICON = '<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 1c-3 0-5.5 1.6-5.5 4v1h11v-1c0-2.4-2.5-4-5.5-4Z"/></svg>';

  function addProfileLink(cell, domain) {
    if (!profiles.has(domain) || cell.querySelector(".si-profile")) return;
    cell.parentNode.classList.add("si-has-profile");
    var p = document.createElement("a");
    p.className = "si-profile";
    p.href = domain + ".html";
    p.title = "SlashIndex profile";
    p.setAttribute("aria-label", "SlashIndex profile for " + domain);
    p.innerHTML = PROFILE_ICON;
    cell.prepend(p);
  }

  function linkifyDomains() {
    table.column(0).nodes().each(function (cell) {
      var existing = cell.querySelector("a:not(.si-profile)");
      if (existing) return addProfileLink(cell, existing.textContent.trim());
      var text = cell.textContent.trim();
      if (!text) return;
      var url = /^https?:\/\//i.test(text) ? text : "https://" + text;
      var a = document.createElement("a");
      a.href = url;
      a.textContent = text;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      cell.textContent = "";
      cell.appendChild(a);
      addProfileLink(cell, text);
    });
  }

  // Click anywhere on a profile row opens its profile, except links, text selection.
  table.table().container().addEventListener("click", function (e) {
    var tr = e.target.closest("tbody tr.si-has-profile");
    if (!tr || e.target.closest("a") || String(window.getSelection())) return;
    var href = tr.querySelector("a.si-profile").href;
    if (e.metaKey || e.ctrlKey) window.open(href, "_blank", "noopener");
    else window.location.href = href;
  });

  // Profile pages for user-submitted blogs (written by build_pages.py).
  var profileScript = document.createElement("script");
  profileScript.src = "profiles.js";
  profileScript.onload = function () {
    profiles = new Set(window.SI_PROFILES || []);
    profileOrder();
    linkifyDomains();
  };
  document.head.appendChild(profileScript);

  table.on("draw", linkifyDomains);
  linkifyDomains();

  // Live blog count in the tagline (follows search/filters).
  var countEl = document.getElementById("si-count");
  function updateCount() {
    if (countEl) countEl.textContent = table.page.info().recordsDisplay.toLocaleString();
  }
  table.on("draw", updateCount);
  updateCount();

  // Full text on hover for ellipsis-truncated cells; set lazily, not for all 55k rows.
  table.table().container().addEventListener("mouseover", function (e) {
    var td = e.target.closest && e.target.closest("td");
    if (td && !td.title) td.title = td.textContent.trim();
  });

  // Mobile: show domain, author, topics only.
  if (window.matchMedia("(max-width: 767px)").matches) {
    table.columns().every(function (idx) {
      if (idx > 2) this.visible(false);
    });
  }

  var footer = document.createElement("footer");
  footer.className = "si-footer";
  footer.innerHTML =
    'A <a href="https://slashpages.net">slash page</a> is a page at a common path like /now, /about or /uses. ' +
    'Sites are gathered from public blog lists and enriched automatically; data may be imperfect. ' +
    '<a href="https://github.com/AvilPage/SlashIndex.fyi/issues">Report an issue</a>.';
  var main = document.querySelector("main.csvtotable") || document.body;
  main.appendChild(footer);

  // --- "slashes" column filter -------------------------------------------
  // The "slashes" column holds a comma-separated list of slash pages found
  // per site (e.g. "now, about"). csvtotable's auto-generated per-column
  // filter is a single-select that only matches whole-cell values (e.g.
  // selecting "now" would miss "now, about"). Replace it with a checkbox
  // dropdown so multiple pages can be selected at once (OR semantics: any
  // selected page matches), and each page matches as a whole word anywhere
  // in the comma-separated list.
  var SENTINEL_TAGS = ["none", "unknown"];
  var headers = table.columns().header().toArray();
  var slashesColIdx = headers.findIndex(function (th) {
    return th.textContent.trim() === "pages";
  });
  if (slashesColIdx === -1) return;

  // Derive page tags from CSV data at runtime
  var tagSet = {};
  table.column(slashesColIdx).data().each(function (val) {
    (val || "").split(",").forEach(function (t) {
      t = t.trim();
      if (t && SENTINEL_TAGS.indexOf(t) === -1) tagSet[t] = true;
    });
  });
  var SLASH_TAGS = Object.keys(tagSet).sort();
  var allTags = SLASH_TAGS.concat(SENTINEL_TAGS);

  var params0 = new URLSearchParams(window.location.search);
  var selected = (params0.get("pages") || "").split(",").filter(function (t) {
    return allTags.indexOf(t) !== -1;
  });

  function applyFilter() {
    table.search.fixed("pages-filter", selected.length ? function (_, data) {
      var cell = (data[slashesColIdx] || "").trim();
      var cellPages = cell.split(",").map(function (s) { return s.trim(); });
      return selected.some(function (tag) { return cellPages.indexOf(tag) !== -1; });
    } : null);
    table.draw();
    syncPanels();
    var params = new URLSearchParams(window.location.search);
    if (selected.length) params.set("pages", selected.join(","));
    else params.delete("pages");
    var qs = params.toString();
    history.replaceState(null, "", qs ? "?" + qs : window.location.pathname);
  }

  var panels = [];

  function syncPanels() {
    panels.forEach(function (panel) {
      var count = selected.length;
      panel.summary.textContent = count ? "pages: " + selected.join(", ") : "Filter pages";
      panel.summary.parentNode.classList.toggle("si-active", count > 0);
      panel.checkboxes.forEach(function (cb) {
        cb.checked = selected.indexOf(cb.value) !== -1;
      });
    });
  }

  function toggleTag(tag, checked) {
    var idx = selected.indexOf(tag);
    if (checked && idx === -1) selected.push(tag);
    if (!checked && idx !== -1) selected.splice(idx, 1);
    applyFilter();
  }

  // Hide the built-in filter at the pages column index (tfoot has two).
  // csvtotable renders a select or a text input depending on version.
  var filterCell = null;
  table.table().container().querySelectorAll("tfoot select, tfoot input").forEach(function (sel) {
    var cell = sel.closest("td, th");
    if (cell && cell.cellIndex === slashesColIdx) {
      sel.style.display = "none";
      filterCell = cell;
    }
  });

  var builtinFilters = [filterCell].filter(Boolean);
  builtinFilters.forEach(function (el) {

    var details = document.createElement("details");
    details.className = "si-pages-filter";
    var summary = document.createElement("summary");
    summary.textContent = "Filter pages";
    details.appendChild(summary);

    var menu = document.createElement("div");
    menu.style.cssText =
      "display:flex;flex-direction:column;gap:2px;padding:.35rem .5rem;" +
      "border:1px solid rgba(127,127,127,.35);border-radius:6px;margin-top:2px;background:inherit;";

    var checkboxes = [];
    allTags.forEach(function (tag) {
      var label = document.createElement("label");
      label.style.cssText = "display:flex;align-items:center;gap:.35rem;font-weight:normal;white-space:nowrap;";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = tag;
      cb.addEventListener("change", function () {
        toggleTag(tag, cb.checked);
      });
      label.appendChild(cb);
      label.appendChild(document.createTextNode(tag));
      menu.appendChild(label);
      checkboxes.push(cb);
    });
    details.appendChild(menu);

    panels.push({ summary: summary, checkboxes: checkboxes });
    el.appendChild(details);
  });

  if (selected.length) applyFilter();

  // --- URL param sync: global search + column selects ---
  var initParams = new URLSearchParams(window.location.search);

  // Global search
  var initQ = initParams.get('q') || '';
  if (initQ) table.search(initQ).draw();
  var searchInput = table.table().container().querySelector('input[type="search"]');
  if (searchInput) {
    if (initQ) searchInput.value = initQ;
    searchInput.addEventListener('input', function () {
      var p = new URLSearchParams(window.location.search);
      if (searchInput.value) p.set('q', searchInput.value);
      else p.delete('q');
      var qs = p.toString();
      history.replaceState(null, '', qs ? '?' + qs : window.location.pathname);
    });
  }

  // Column selects (skip pages column — already handled above)
  table.table().container().querySelectorAll('tfoot select').forEach(function (sel) {
    var cell = sel.closest('td, th');
    if (!cell) return;
    var colIdx = cell.cellIndex;
    if (colIdx === slashesColIdx) return;
    var colName = (headers[colIdx] && headers[colIdx].textContent.trim().toLowerCase()) || ('col' + colIdx);
    var initVal = initParams.get(colName) || '';
    if (initVal) {
      sel.value = initVal;
      table.column(colIdx).search(initVal).draw();
    }
    sel.addEventListener('change', function () {
      var p = new URLSearchParams(window.location.search);
      if (sel.value) p.set(colName, sel.value);
      else p.delete(colName);
      var qs = p.toString();
      history.replaceState(null, '', qs ? '?' + qs : window.location.pathname);
    });
  });

  var scoreIdx = table.columns().header().toArray().map(function(th) { return th.textContent.trim(); }).indexOf('score');

  // Hide score column
  if (scoreIdx !== -1) {
    table.column(scoreIdx).visible(false);
  }

  // Order rows: profiles first, then score (desc); shuffle within each group.
  // Re-run once profiles.js loads, since profile domains arrive async.
  function orderRows() {
    var rows = table.rows().data().toArray();

    function shuffle(arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
    }

    if (scoreIdx === -1) {
      // no score column — fall back to plain shuffle
      shuffle(rows);
      table.clear().rows.add(rows).draw();
      return;
    }

    var groups = {};
    rows.forEach(function(row) {
      var s = parseInt(row[scoreIdx], 10) || 0;
      if (profiles.has(String(row[0]).trim())) s += 1000;
      if (!groups[s]) groups[s] = [];
      groups[s].push(row);
    });

    var sorted = Object.keys(groups).map(Number).sort(function(a, b) { return b - a; });
    var result = [];
    sorted.forEach(function(s) {
      var g = groups[s];
      shuffle(g);
      result = result.concat(g);
    });

    table.clear().rows.add(result).draw();
  }
  orderRows();
  profileOrder = orderRows;
})();
