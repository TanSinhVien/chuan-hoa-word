(() => {
  const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

  const state = {
    fileId: null,
    filename: "",
    fileSize: 0,
    paragraphs: [],       // All non-empty paragraphs from /analyze
    headings: new Map(),  // id -> { id, text, level, selected }
    captions: new Map(),  // id -> { id, text, type, selected }
    selectedContextId: null,
  };

  // DOM refs
  const pills = {
    1: document.getElementById("pill-step1"),
    2: document.getElementById("pill-step2"),
    3: document.getElementById("pill-step3"),
  };
  const screens = {
    1: document.getElementById("step1-screen"),
    2: document.getElementById("step2-screen"),
    3: document.getElementById("step3-screen"),
  };

  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("file-input");
  const uploadStatus = document.getElementById("upload-status");

  const activeFilename = document.getElementById("active-filename");
  const activeFilemeta = document.getElementById("active-filemeta");
  const headingListEl = document.getElementById("heading-list");
  const headingCountEl = document.getElementById("heading-count");
  const captionListEl = document.getElementById("caption-list");
  const captionCountEl = document.getElementById("caption-count");
  const contextPreviewEl = document.getElementById("context-preview");

  const addHeadingSearch = document.getElementById("add-heading-search");
  const addHeadingResults = document.getElementById("add-heading-results");
  const addCaptionSearch = document.getElementById("add-caption-search");
  const addCaptionResults = document.getElementById("add-caption-results");

  const tocPosSelect = document.getElementById("opt-toc-position");
  const tocCheckbox = document.getElementById("opt-toc");
  const tocLevelsSelect = document.getElementById("opt-toc-levels");
  const tocPreviewWrap = document.getElementById("toc-preview-wrap");
  const tocPreviewPaper = document.getElementById("toc-preview-paper");
  const tocPreviewLines = document.getElementById("toc-preview-lines");
  const tocPreviewExtras = document.getElementById("toc-preview-extras");
  const tocPreviewCount = document.getElementById("toc-preview-count");
  const tocPreviewMeta = document.getElementById("toc-preview-meta");
  const fontNameSelect = document.getElementById("opt-font-name");
  const fontSizeInput = document.getElementById("opt-font-size");
  const listTableCb = document.getElementById("opt-list-table");
  const listFigureCb = document.getElementById("opt-list-figure");
  const listChartCb = document.getElementById("opt-list-chart");
  const pnStartSelect = document.getElementById("opt-pn-start");
  const presetSelect = document.getElementById("opt-preset");

  const scanBtn = document.getElementById("scan-btn");
  const scanOutput = document.getElementById("scan-output");
  const applyBtn = document.getElementById("apply-btn");
  const applyStatus = document.getElementById("apply-status");

  const downloadLink = document.getElementById("download-link");
  const doneSummary = document.getElementById("done-summary");
  const doneStats = document.getElementById("done-stats");

  // Main Header Tabs (Word Tự Động / Dịch vụ Tiểu Luận / Cẩm Nang Viết Luận / Kênh Truyền Thông)
  const navTabs = Array.from(document.querySelectorAll(".nav-tab"));
  const tabPanels = {
    word: document.getElementById("tab-word"),
    service: document.getElementById("tab-service"),
    guide: document.getElementById("tab-guide"),
    social: document.getElementById("tab-social"),
  };

  function switchTab(tabKey) {
    navTabs.forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === tabKey));
    Object.entries(tabPanels).forEach(([key, el]) => {
      if (el) el.hidden = key !== tabKey;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  navTabs.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Sub-tabs inside Dịch vụ Tiểu Luận (Bài Mẫu / Bảng Giá)
  const subtabBtns = Array.from(document.querySelectorAll(".subtab-btn"));
  const subtabPanels = {
    samples: document.getElementById("subtab-samples"),
    pricing: document.getElementById("subtab-pricing"),
  };
  subtabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.subtab;
      subtabBtns.forEach((b) => b.classList.toggle("active", b.dataset.subtab === target));
      Object.entries(subtabPanels).forEach(([key, el]) => {
        if (el) el.hidden = key !== target;
      });
    });
  });

  // Navigation
  function goStep(step) {
    switchTab("word");
    [1, 2, 3].forEach((s) => {
      screens[s].hidden = s !== step;
      pills[s].classList.toggle("active", s === step);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  Object.entries(pills).forEach(([stepNum, btn]) => {
    btn.addEventListener("click", () => {
      if (!btn.disabled) goStep(Number(stepNum));
    });
  });

  document.getElementById("change-file-btn").addEventListener("click", () => goStep(1));
  document.getElementById("back-to-edit-btn").addEventListener("click", () => goStep(2));
  document.getElementById("start-new-btn").addEventListener("click", () => {
    fileInput.value = "";
    uploadStatus.textContent = "";
    uploadStatus.className = "status-msg";
    goStep(1);
  });

  // Upload handlers
  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
  });
  fileInput.addEventListener("change", () => {
    if (fileInput.files.length) handleFile(fileInput.files[0]);
  });

  function setStatus(el, text, type = "") {
    el.textContent = text;
    el.className = `status-msg ${el.id === "apply-status" ? "inline " : ""}${type}`.trim();
  }

  function formatKB(bytes) {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function handleFile(file) {
    if (!file.name.toLowerCase().endsWith(".docx")) {
      fileInput.value = "";
      setStatus(uploadStatus, "Chỉ hỗ trợ định dạng file Word (.docx).", "error");
      return;
    }
    if (file.size > MAX_BYTES) {
      fileInput.value = "";
      setStatus(uploadStatus, "File quá 10MB", "error");
      return;
    }

    setStatus(uploadStatus, "Đang tải file lên và phân tích cấu trúc...");
    try {
      const fd = new FormData();
      fd.append("file", file);

      const upRes = await fetch("/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.detail || "Lỗi tải file lên.");

      const anRes = await fetch(`/analyze/${upData.file_id}`);
      const anData = await anRes.json();
      if (!anRes.ok) throw new Error(anData.detail || "Lỗi phân tích file.");

      state.fileId = upData.file_id;
      state.filename = upData.filename;
      state.fileSize = upData.size;
      state.paragraphs = anData.paragraphs || [];
      state.headings.clear();
      state.captions.clear();
      state.selectedContextId = null;

      state.paragraphs.forEach((p) => {
        if (p.heading) {
          state.headings.set(p.id, { id: p.id, text: p.text, level: p.level, selected: true });
        }
      });

      (anData.captions || []).forEach((c) => {
        state.captions.set(c.id, { id: c.id, text: c.text, type: c.type, selected: true });
      });

      activeFilename.textContent = state.filename;
      activeFilemeta.textContent = ` · ${formatKB(state.fileSize)} · Cỡ chữ gốc: ${anData.body_size}pt · ${anData.total_tables} bảng`;

      renderHeadings();
      renderCaptions();
      refreshDynamicSelects();
      contextPreviewEl.textContent = "Bấm vào một đề mục bất kỳ để xem các đoạn văn xung quanh.";
      scanOutput.hidden = true;
      setStatus(uploadStatus, "", "");
      setStatus(applyStatus, "", "");

      pills[2].disabled = false;
      pills[3].disabled = true;
      goStep(2);
    } catch (err) {
      setStatus(uploadStatus, err.message || "Có lỗi xảy ra.", "error");
    }
  }

  function renderHeadings() {
    headingListEl.innerHTML = "";
    const items = Array.from(state.headings.values()).sort((a, b) => a.id - b.id);
    const activeCount = items.filter((i) => i.selected).length;
    headingCountEl.textContent = String(activeCount);

    if (!items.length) {
      headingListEl.innerHTML = '<div class="empty-note">Chưa phát hiện đề mục nào. Dùng ô tìm kiếm bên dưới để thêm thủ công.</div>';
      renderTocPreview();
      return;
    }

    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = `item-row${state.selectedContextId === item.id ? " selected-row" : ""}`;

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = item.selected;
      cb.addEventListener("change", (e) => {
        e.stopPropagation();
        item.selected = cb.checked;
        headingCountEl.textContent = String(Array.from(state.headings.values()).filter((i) => i.selected).length);
        refreshDynamicSelects();
        renderTocPreview();
      });

      const txt = document.createElement("div");
      txt.className = "item-text";
      txt.textContent = item.text;

      const sel = document.createElement("select");
      sel.className = "item-level-select";
      [1, 2, 3].forEach((lvl) => {
        const opt = document.createElement("option");
        opt.value = String(lvl);
        opt.textContent = `H${lvl}`;
        if (item.level === lvl) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener("click", (e) => e.stopPropagation());
      sel.addEventListener("change", () => {
        item.level = Number(sel.value);
        refreshDynamicSelects();
        renderTocPreview();
      });

      row.addEventListener("click", () => showContext(item.id));
      row.append(cb, txt, sel);
      headingListEl.appendChild(row);
    });
    renderTocPreview();
  }

  function renderTocPreview() {
    if (!tocPreviewWrap || !tocPreviewLines) return;
    const enabled = tocCheckbox ? tocCheckbox.checked : true;
    const fontName = fontNameSelect ? fontNameSelect.value : "Times New Roman";
    const fontSize = fontSizeInput ? fontSizeInput.value : "13";

    if (tocPreviewPaper) {
      tocPreviewPaper.style.fontFamily = `"${fontName}", "Times New Roman", serif`;
    }
    if (tocPreviewMeta) {
      tocPreviewMeta.textContent = `${fontName} ${fontSize}pt · A4`;
    }

    const maxLevel = tocLevelsSelect ? Number(tocLevelsSelect.value) : 3;
    const selected = Array.from(state.headings.values())
      .filter((h) => h.selected && h.level <= maxLevel)
      .sort((a, b) => a.id - b.id);

    if (tocPreviewCount) {
      tocPreviewCount.textContent = String(enabled ? selected.length : 0);
    }

    tocPreviewLines.innerHTML = "";
    if (!enabled) {
      tocPreviewLines.innerHTML = '<div class="empty-note" style="font-family:inherit;">Đang tắt chèn Mục lục tự động. Tích chọn ở mục 2 để bật lại.</div>';
    } else if (!selected.length) {
      tocPreviewLines.innerHTML = '<div class="empty-note" style="font-family:inherit;">Chưa có đề mục nào được chọn để hiển thị trong Mục lục.</div>';
    } else {
      selected.forEach((h, i) => {
        const row = document.createElement("div");
        row.className = `toc-line lvl-${h.level}`;

        const textSpan = document.createElement("span");
        textSpan.className = "toc-line-text";
        textSpan.textContent = h.text;

        const dots = document.createElement("span");
        dots.className = "toc-line-dots";

        const pageSpan = document.createElement("span");
        pageSpan.className = "toc-line-page";
        pageSpan.textContent = String(i + 1);

        row.append(textSpan, dots, pageSpan);
        tocPreviewLines.appendChild(row);
      });
    }

    // Optional live preview for Danh mục bảng / hình ảnh / biểu đồ
    if (tocPreviewExtras) {
      tocPreviewExtras.innerHTML = "";
      const caps = Array.from(state.captions.values()).filter((c) => c.selected).sort((a, b) => a.id - b.id);
      const sections = [
        { show: listTableCb && listTableCb.checked, type: "table", title: "DANH MỤC BẢNG" },
        { show: listFigureCb && listFigureCb.checked, type: "figure", title: "DANH MỤC HÌNH ẢNH" },
        { show: listChartCb && listChartCb.checked, type: "chart", title: "DANH MỤC BIỂU ĐỒ" },
      ];
      sections.forEach((sec) => {
        if (!sec.show) return;
        const matched = caps.filter((c) => c.type === sec.type);
        const block = document.createElement("div");
        block.className = "toc-extra-block";
        const heading = document.createElement("div");
        heading.className = "toc-paper-title";
        heading.textContent = sec.title;
        block.appendChild(heading);

        const listDiv = document.createElement("div");
        listDiv.className = "toc-paper-lines";
        if (!matched.length) {
          listDiv.innerHTML = '<div class="empty-note" style="font-family:inherit;">Chưa có chú thích nào thuộc mục này.</div>';
        } else {
          matched.forEach((c, idx) => {
            const row = document.createElement("div");
            row.className = "toc-line lvl-2";
            row.style.paddingLeft = "0";
            const ts = document.createElement("span");
            ts.className = "toc-line-text";
            ts.textContent = c.text;
            const d = document.createElement("span");
            d.className = "toc-line-dots";
            const pg = document.createElement("span");
            pg.className = "toc-line-page";
            pg.textContent = String(idx + 2);
            row.append(ts, d, pg);
            listDiv.appendChild(row);
          });
        }
        block.appendChild(listDiv);
        tocPreviewExtras.appendChild(block);
      });
    }
  }

  [tocCheckbox, tocLevelsSelect, fontNameSelect, fontSizeInput, listTableCb, listFigureCb, listChartCb].forEach((el) => {
    if (el) el.addEventListener("change", renderTocPreview);
  });

  function renderCaptions() {
    captionListEl.innerHTML = "";
    const items = Array.from(state.captions.values()).sort((a, b) => a.id - b.id);
    const activeCount = items.filter((i) => i.selected).length;
    captionCountEl.textContent = String(activeCount);

    if (!items.length) {
      captionListEl.innerHTML = '<div class="empty-note">Không phát hiện chú thích Bảng/Hình nào.</div>';
      return;
    }

    const typeLabels = { table: "Bảng", figure: "Hình", chart: "Biểu đồ" };

    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "item-row";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = item.selected;
      cb.addEventListener("change", () => {
        item.selected = cb.checked;
        captionCountEl.textContent = String(Array.from(state.captions.values()).filter((i) => i.selected).length);
        renderTocPreview();
      });

      const txt = document.createElement("div");
      txt.className = "item-text";
      txt.textContent = item.text;

      const sel = document.createElement("select");
      sel.className = "item-level-select";
      Object.entries(typeLabels).forEach(([val, label]) => {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = label;
        if (item.type === val) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener("change", () => {
        item.type = sel.value;
      });

      row.append(cb, txt, sel);
      captionListEl.appendChild(row);
    });
  }

  function showContext(paraId) {
    state.selectedContextId = paraId;
    renderHeadings();
    const pos = state.paragraphs.findIndex((p) => p.id === paraId);
    if (pos === -1) return;

    const slice = state.paragraphs.slice(Math.max(0, pos - 1), Math.min(state.paragraphs.length, pos + 2));
    contextPreviewEl.innerHTML = "";
    slice.forEach((p) => {
      const div = document.createElement("div");
      if (p.id === paraId) div.className = "context-current";
      div.textContent = p.text.length > 180 ? `${p.text.slice(0, 180)}…` : p.text;
      contextPreviewEl.appendChild(div);
    });
  }

  function refreshDynamicSelects() {
    const h1s = Array.from(state.headings.values())
      .filter((h) => h.selected && h.level === 1)
      .sort((a, b) => a.id - b.id);

    const prevToc = tocPosSelect.value;
    tocPosSelect.innerHTML = `
      <option value="first_heading">Trước đề mục đầu tiên</option>
      <option value="start">Đầu file</option>
    `;
    h1s.forEach((h) => {
      const opt = document.createElement("option");
      opt.value = `before:${h.id}`;
      opt.textContent = `Trước: ${h.text.slice(0, 42)}`;
      tocPosSelect.appendChild(opt);
    });
    if (Array.from(tocPosSelect.options).some((o) => o.value === prevToc)) {
      tocPosSelect.value = prevToc;
    }

    const prevPn = pnStartSelect.value;
    pnStartSelect.innerHTML = `
      <option value="first_heading">Từ đề mục đầu tiên (ẩn bìa/mục lục)</option>
      <option value="start">Từ đầu file</option>
    `;
    h1s.forEach((h) => {
      const opt = document.createElement("option");
      opt.value = `from:${h.id}`;
      opt.textContent = `Từ: ${h.text.slice(0, 42)}`;
      pnStartSelect.appendChild(opt);
    });
    if (Array.from(pnStartSelect.options).some((o) => o.value === prevPn)) {
      pnStartSelect.value = prevPn;
    }
  }

  // Search to add missed heading / caption
  function bindSearch(inputEl, resultsEl, existingMap, onPick) {
    inputEl.addEventListener("input", () => {
      const q = inputEl.value.trim().toLowerCase();
      if (q.length < 2) {
        resultsEl.hidden = true;
        return;
      }
      const matches = state.paragraphs
        .filter((p) => !existingMap.has(p.id) && p.text.toLowerCase().includes(q))
        .slice(0, 10);

      resultsEl.innerHTML = "";
      if (!matches.length) {
        resultsEl.innerHTML = '<div class="empty-note">Không tìm thấy đoạn phù hợp.</div>';
      } else {
        matches.forEach((m) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "search-result-btn";
          btn.textContent = m.text.length > 120 ? `${m.text.slice(0, 120)}…` : m.text;
          btn.addEventListener("click", () => {
            onPick(m);
            inputEl.value = "";
            resultsEl.hidden = true;
          });
          resultsEl.appendChild(btn);
        });
      }
      resultsEl.hidden = false;
    });
  }

  bindSearch(addHeadingSearch, addHeadingResults, state.headings, (p) => {
    state.headings.set(p.id, { id: p.id, text: p.text, level: p.level || 2, selected: true });
    renderHeadings();
    refreshDynamicSelects();
  });

  bindSearch(addCaptionSearch, addCaptionResults, state.captions, (p) => {
    const lower = p.text.toLowerCase();
    const type = lower.startsWith("bảng") ? "table" : lower.startsWith("biểu đồ") ? "chart" : "figure";
    state.captions.set(p.id, { id: p.id, text: p.text, type, selected: true });
    renderCaptions();
  });

  // Presets
  presetSelect.addEventListener("change", () => {
    if (presetSelect.value === "thesis") {
      document.getElementById("opt-font-name").value = "Times New Roman";
      document.getElementById("opt-font-size").value = "13";
      document.getElementById("opt-margin-left").value = "3.5";
      document.getElementById("opt-margin-right").value = "2.0";
      document.getElementById("opt-margin-top").value = "2.5";
      document.getElementById("opt-margin-bottom").value = "2.5";
      document.getElementById("opt-line-spacing").value = "1.5";
      document.getElementById("opt-indent").value = "1.27";
    } else if (presetSelect.value === "report") {
      document.getElementById("opt-font-name").value = "Calibri";
      document.getElementById("opt-font-size").value = "12";
      document.getElementById("opt-margin-left").value = "2.5";
      document.getElementById("opt-margin-right").value = "2.0";
      document.getElementById("opt-margin-top").value = "2.0";
      document.getElementById("opt-margin-bottom").value = "2.0";
      document.getElementById("opt-line-spacing").value = "1.3";
      document.getElementById("opt-indent").value = "0";
    }
  });

  // Scan errors
  scanBtn.addEventListener("click", async () => {
    if (!state.fileId) return;
    scanBtn.disabled = true;
    scanBtn.textContent = "Đang quét...";
    try {
      const res = await fetch(`/scan/${state.fileId}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Lỗi khi quét.");

      scanOutput.hidden = false;
      if (!data.count) {
        scanOutput.innerHTML = '<div style="color:#16a34a;font-weight:600;">Không phát hiện lỗi dấu cách hoặc dấu câu!</div>';
      } else {
        scanOutput.innerHTML = `<div style="font-weight:700;margin-bottom:6px;">Phát hiện ${data.count} điểm cần lưu ý:</div>` +
          data.issues.map((i) => `<div class="scan-item"><strong>${i.type}:</strong> ${escapeHtml(i.snippet)}</div>`).join("");
      }
    } catch (err) {
      scanOutput.hidden = false;
      scanOutput.innerHTML = `<div style="color:#dc2626;">${escapeHtml(err.message)}</div>`;
    } finally {
      scanBtn.disabled = false;
      scanBtn.textContent = "Quét lỗi dấu cách & dấu câu";
    }
  });

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  // Apply formatting
  applyBtn.addEventListener("click", async () => {
    if (!state.fileId) return;
    applyBtn.disabled = true;
    setStatus(applyStatus, "Đang chuẩn hóa file Word...");

    function valOrPlaceholder(id, fallbackBlank = false) {
      const el = document.getElementById(id);
      if (!el) return "";
      const v = el.value.trim();
      if (v) return v;
      if (fallbackBlank) return "";
      const ph = (el.getAttribute("placeholder") || "").trim();
      return ph.replace(/^VD:\s*/i, "");
    }

    const payload = {
      file_id: state.fileId,
      cover_page: {
        enabled: coverCheckbox ? coverCheckbox.checked : false,
        topic: valOrPlaceholder("cov-topic", false),
        school_key: document.getElementById("cov-school").value,
        faculty: valOrPlaceholder("cov-faculty", false),
        advisor: valOrPlaceholder("cov-advisor", true),
        student_name: valOrPlaceholder("cov-student-name", true),
        subject: valOrPlaceholder("cov-subject", false),
        student_id: valOrPlaceholder("cov-student-id", true),
        class_name: valOrPlaceholder("cov-class", true),
        city: valOrPlaceholder("cov-city", false),
        date: valOrPlaceholder("cov-date", false),
      },
      headings: Array.from(state.headings.values())
        .filter((h) => h.selected)
        .map((h) => ({ id: h.id, level: h.level })),
      captions: Array.from(state.captions.values())
        .filter((c) => c.selected)
        .map((c) => ({ id: c.id, type: c.type })),
      toc: document.getElementById("opt-toc").checked,
      toc_levels: Number(document.getElementById("opt-toc-levels").value),
      toc_position: tocPosSelect.value,
      update_fields: document.getElementById("opt-update-fields").checked,
      list_table: document.getElementById("opt-list-table").checked,
      list_figure: document.getElementById("opt-list-figure").checked,
      list_chart: document.getElementById("opt-list-chart").checked,
      lists_position: document.getElementById("opt-lists-position").value,
      lists_own_page: document.getElementById("opt-lists-own-page").checked,
      apply_font: document.getElementById("opt-apply-font").checked,
      font_name: document.getElementById("opt-font-name").value,
      font_size: Number(document.getElementById("opt-font-size").value),
      body_color: document.getElementById("opt-body-color").value,
      apply_margins: document.getElementById("opt-apply-margins").checked,
      margin_left: Number(document.getElementById("opt-margin-left").value),
      margin_right: Number(document.getElementById("opt-margin-right").value),
      margin_top: Number(document.getElementById("opt-margin-top").value),
      margin_bottom: Number(document.getElementById("opt-margin-bottom").value),
      apply_paragraph: document.getElementById("opt-apply-paragraph").checked,
      alignment: document.getElementById("opt-alignment").value,
      line_spacing: Number(document.getElementById("opt-line-spacing").value),
      para_space_before: Number(document.getElementById("opt-space-before").value),
      para_space_after: Number(document.getElementById("opt-space-after").value),
      first_line_indent: Number(document.getElementById("opt-indent").value),
      keep_centered: document.getElementById("opt-keep-centered").checked,
      apply_heading_look: document.getElementById("opt-apply-heading-look").checked,
      heading_styles: {
        "1": {
          size: Number(document.getElementById("h1-size").value),
          align: document.getElementById("h1-align").value,
          bold: document.getElementById("h1-bold").checked,
          italic: document.getElementById("h1-italic").checked,
          upper: document.getElementById("h1-upper").checked,
          color: document.getElementById("opt-body-color").value,
        },
        "2": {
          size: Number(document.getElementById("h2-size").value),
          align: document.getElementById("h2-align").value,
          bold: document.getElementById("h2-bold").checked,
          italic: document.getElementById("h2-italic").checked,
          upper: document.getElementById("h2-upper").checked,
          color: document.getElementById("opt-body-color").value,
        },
        "3": {
          size: Number(document.getElementById("h3-size").value),
          align: document.getElementById("h3-align").value,
          bold: document.getElementById("h3-bold").checked,
          italic: document.getElementById("h3-italic").checked,
          upper: document.getElementById("h3-upper").checked,
          color: document.getElementById("opt-body-color").value,
        },
      },
      apply_page_breaks: document.getElementById("opt-apply-page-breaks").checked,
      h1_new_page: document.getElementById("opt-apply-page-breaks").checked,
      page_numbers: document.getElementById("opt-page-numbers").checked,
      pn_start: pnStartSelect.value,
      pn_start_at: Number(document.getElementById("opt-pn-start-at").value),
      page_number_vertical: document.getElementById("opt-pn-vertical").value,
      page_number_align: document.getElementById("opt-pn-align").value,
      page_number_format: document.getElementById("opt-pn-format").value,
      clean_file: document.getElementById("opt-clean-file").checked,
      sort_references: document.getElementById("opt-sort-refs").checked,
    };

    try {
      const res = await fetch("/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Lỗi xử lý file.");

      downloadLink.href = data.download_url;
      doneSummary.textContent = `Đã chuẩn hóa xong file "${state.filename}".`;
      const st = data.stats || {};
      doneStats.innerHTML = [
        `${st.headings_applied || 0} đề mục`,
        `${st.captions_applied || 0} chú thích bảng/hình`,
        `${st.tables_styled || 0} bảng đã căn chỉnh`,
        `${st.blanks_removed || 0} dòng trống thừa đã dọn`,
      ].map((t) => `<span class="stat-chip">${t}</span>`).join("");

      pills[3].disabled = false;
      setStatus(applyStatus, "", "");
      goStep(3);
    } catch (err) {
      setStatus(applyStatus, err.message || "Có lỗi xảy ra.", "error");
    } finally {
      applyBtn.disabled = false;
    }
  });

  // Section 0: Cover page checkbox ("Trình bày", unchecked by default) & school logo preview
  const coverCheckbox = document.getElementById("opt-cover-enabled");
  const coverFields = document.getElementById("cover-fields");
  const covSchoolSelect = document.getElementById("cov-school");
  const covSchoolLogo = document.getElementById("cov-school-logo");
  const covSchoolSearch = document.getElementById("cov-school-search");

  if (coverCheckbox && coverFields) {
    coverFields.hidden = !coverCheckbox.checked;
    coverCheckbox.addEventListener("change", () => {
      coverFields.hidden = !coverCheckbox.checked;
    });
  }

  function updateSchoolLogo() {
    if (covSchoolSelect && covSchoolLogo && covSchoolSelect.value) {
      covSchoolLogo.src = `/static/logos/${covSchoolSelect.value}.png`;
    }
  }

  if (covSchoolSelect && covSchoolLogo) {
    covSchoolSelect.addEventListener("change", updateSchoolLogo);
  }

  if (covSchoolSearch && covSchoolSelect) {
    const normalizeVn = (s) =>
      String(s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "d")
        .toLowerCase();

    const allSchools = Array.from(covSchoolSelect.querySelectorAll("option")).map((opt) => ({
      value: opt.value,
      text: opt.textContent,
      norm: normalizeVn(`${opt.value} ${opt.textContent}`),
    }));

    covSchoolSearch.addEventListener("input", () => {
      const q = normalizeVn(covSchoolSearch.value.trim());
      const prevVal = covSchoolSelect.value;
      covSchoolSelect.innerHTML = "";
      let firstVal = null;
      let keptPrev = false;

      const matched = q ? allSchools.filter((o) => o.norm.includes(q)) : allSchools;
      matched.forEach((o) => {
        const opt = document.createElement("option");
        opt.value = o.value;
        opt.textContent = o.text;
        if (o.value === prevVal) keptPrev = true;
        if (firstVal === null) firstVal = o.value;
        covSchoolSelect.appendChild(opt);
      });

      if (keptPrev) {
        covSchoolSelect.value = prevVal;
      } else if (firstVal !== null) {
        covSchoolSelect.value = firstVal;
      }
      updateSchoolLogo();
    });
  }

  // Floating "Báo Lỗi" button -> scroll to #feedback-section
  const floatReportBtn = document.getElementById("float-report-btn");
  const feedbackSection = document.getElementById("feedback-section");
  if (floatReportBtn && feedbackSection) {
    floatReportBtn.addEventListener("click", () => {
      const cat = document.getElementById("fb-category");
      if (cat) cat.value = "Báo lỗi định dạng";
      feedbackSection.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        const msg = document.getElementById("fb-message");
        if (msg) msg.focus();
      }, 450);
    });
  }

  // Floating "Góp Quỹ Nuôi Web" modal
  const floatDonateBtn = document.getElementById("float-donate-btn");
  const donateModal = document.getElementById("donate-modal");
  const donateCloseBtn = document.getElementById("donate-close-btn");

  function openDonate() {
    if (donateModal) donateModal.hidden = false;
  }
  function closeDonate() {
    if (donateModal) donateModal.hidden = true;
  }

  if (floatDonateBtn) floatDonateBtn.addEventListener("click", openDonate);
  if (donateCloseBtn) donateCloseBtn.addEventListener("click", closeDonate);
  if (donateModal) {
    donateModal.addEventListener("click", (e) => {
      if (e.target === donateModal) closeDonate();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && donateModal && !donateModal.hidden) closeDonate();
  });

  // Render 50 Cẩm Nang Viết Luận articles (async from /static/guides_data.json + SVG visuals)
  const guideGrid = document.getElementById("guide-grid");
  const guideListView = document.getElementById("guide-list-view");
  const guideReaderView = document.getElementById("guide-reader-view");
  const guideBackBtn = document.getElementById("guide-back-btn");
  const guideCopyLinkBtn = document.getElementById("guide-copy-link-btn");
  const guideTryToolBtn = document.getElementById("guide-try-tool-btn");
  const guideToServiceBtn = document.getElementById("guide-to-service-btn");
  const guideSearchInput = document.getElementById("guide-search");
  const guideCatBar = document.getElementById("guide-cat-bar");
  const guideCountBadge = document.getElementById("guide-count-badge");
  const guideReaderVisual = document.getElementById("guide-reader-visual");
  const guidePrevNext = document.getElementById("guide-prev-next");
  const guideRelatedWrap = document.getElementById("guide-related-wrap");
  const guideRelatedGrid = document.getElementById("guide-related-grid");
  const readProgressBar = document.getElementById("read-progress");

  let allGuides = [];
  let activeGuideCat = "ALL";
  let currentOpenGuide = null;

  const normalizeGuideText = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "d")
      .toLowerCase();

  function updateReadProgress() {
    if (!readProgressBar) return;
    if (!guideReaderView || guideReaderView.hidden || (tabPanels.guide && tabPanels.guide.hidden)) {
      readProgressBar.style.width = "0%";
      return;
    }
    const h = document.documentElement.scrollHeight - window.innerHeight;
    readProgressBar.style.width = h > 0 ? `${Math.min(100, Math.round((window.scrollY / h) * 100))}%` : "0%";
  }
  window.addEventListener("scroll", updateReadProgress, { passive: true });

  function openGuideArticle(article) {
    if (!guideListView || !guideReaderView || !article) return;
    currentOpenGuide = article;
    document.getElementById("guide-reader-tag").textContent = article.tag;
    document.getElementById("guide-reader-date").textContent = `🕒 ${article.readMin || 5} phút đọc · Cập nhật ${article.date}`;
    document.getElementById("guide-reader-title").textContent = article.title;
    if (guideReaderVisual && window.getGuideSvg) {
      guideReaderVisual.innerHTML = window.getGuideSvg(article.visual, article.id, article.tag, article.title);
    }
    document.getElementById("guide-reader-body").innerHTML = article.content;

    // Prev / Next navigation
    if (guidePrevNext) {
      const idx = allGuides.findIndex((g) => g.id === article.id);
      const prevG = idx > 0 ? allGuides[idx - 1] : null;
      const nextG = idx >= 0 && idx + 1 < allGuides.length ? allGuides[idx + 1] : null;
      guidePrevNext.innerHTML = "";
      if (prevG) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-secondary btn-sm";
        b.textContent = `← Cẩm nang Số ${prevG.id}`;
        b.addEventListener("click", () => openGuideArticle(prevG));
        guidePrevNext.appendChild(b);
      } else {
        guidePrevNext.appendChild(document.createElement("span"));
      }
      if (nextG) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-secondary btn-sm";
        b.textContent = `Cẩm nang Số ${nextG.id} →`;
        b.addEventListener("click", () => openGuideArticle(nextG));
        guidePrevNext.appendChild(b);
      } else {
        guidePrevNext.appendChild(document.createElement("span"));
      }
    }

    // Related guides (internal linking)
    if (guideRelatedWrap && guideRelatedGrid) {
      const byId = new Map(allGuides.map((g) => [g.id, g]));
      const rels = (article.related || []).map((rid) => byId.get(rid)).filter((g) => g && g.id !== article.id).slice(0, 4);
      guideRelatedGrid.innerHTML = "";
      if (rels.length) {
        rels.forEach((rg) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "rel-card";
          btn.innerHTML = `
            <span class="service-tag">${escapeHtml(rg.tag)}</span>
            <strong>${escapeHtml(rg.title)}</strong>
            <span class="muted">🕒 ${rg.readMin || 5} phút đọc →</span>
          `;
          btn.addEventListener("click", () => openGuideArticle(rg));
          guideRelatedGrid.appendChild(btn);
        });
        guideRelatedWrap.hidden = false;
      } else {
        guideRelatedWrap.hidden = true;
      }
    }

    guideListView.hidden = true;
    guideReaderView.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(updateReadProgress, 120);
  }

  function renderGuideCards() {
    if (!guideGrid) return;
    const q = normalizeGuideText(guideSearchInput ? guideSearchInput.value.trim() : "");
    const filtered = allGuides.filter((art) => {
      if (activeGuideCat !== "ALL" && art.tag !== activeGuideCat) return false;
      if (q) {
        const hay = normalizeGuideText(`${art.id} ${art.tag} ${art.title} ${art.excerpt}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (guideCountBadge) guideCountBadge.textContent = `${filtered.length} / ${allGuides.length} bài`;
    guideGrid.innerHTML = "";
    if (!filtered.length) {
      guideGrid.innerHTML = '<div class="empty-note" style="grid-column:1/-1;text-align:center;padding:24px;">Không tìm thấy bài cẩm nang phù hợp. Thử từ khóa khác như AI, Turnitin, Word, SPSS...</div>';
      return;
    }

    filtered.forEach((art) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "guide-card guide-card-visual";
      const thumbSvg = window.getGuideSvg ? window.getGuideSvg(art.visual, art.id, art.tag, art.title) : "";
      card.innerHTML = `
        <div class="guide-card-thumb">${thumbSvg}</div>
        <div class="guide-card-body">
          <div class="guide-card-top">
            <span class="service-tag">${escapeHtml(art.tag)}</span>
            <span class="guide-date">🕒 ${art.readMin || 5} phút đọc</span>
          </div>
          <h3>${escapeHtml(art.title)}</h3>
          <p>${escapeHtml(art.excerpt)}</p>
          <div class="guide-readmore">Đọc chi tiết →</div>
        </div>
      `;
      card.addEventListener("click", () => openGuideArticle(art));
      guideGrid.appendChild(card);
    });
  }

  function buildGuideCategories() {
    if (!guideCatBar) return;
    const counts = new Map();
    allGuides.forEach((g) => counts.set(g.tag, (counts.get(g.tag) || 0) + 1));
    const cats = [{ key: "ALL", label: `Tất cả (${allGuides.length})` }].concat(
      Array.from(counts.entries()).map(([k, c]) => ({ key: k, label: `${k} (${c})` }))
    );
    guideCatBar.innerHTML = "";
    cats.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cat-chip${activeGuideCat === c.key ? " active" : ""}`;
      btn.textContent = c.label;
      btn.addEventListener("click", () => {
        activeGuideCat = c.key;
        guideCatBar.querySelectorAll(".cat-chip").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        renderGuideCards();
      });
      guideCatBar.appendChild(btn);
    });
  }

  if (guideSearchInput) {
    guideSearchInput.addEventListener("input", renderGuideCards);
  }

  if (typeof window.loadCamNangArticles === "function") {
    window.loadCamNangArticles().then((list) => {
      allGuides = list;
      buildGuideCategories();
      renderGuideCards();
      const params = new URLSearchParams(window.location.search);
      const gId = Number(params.get("guide"));
      if (gId) {
        const hit = allGuides.find((g) => g.id === gId);
        if (hit) {
          switchTab("guide");
          openGuideArticle(hit);
        }
      }
    });
  }

  if (guideBackBtn && guideListView && guideReaderView) {
    guideBackBtn.addEventListener("click", () => {
      guideReaderView.hidden = true;
      guideListView.hidden = false;
      updateReadProgress();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (guideCopyLinkBtn) {
    guideCopyLinkBtn.addEventListener("click", async () => {
      if (!currentOpenGuide) return;
      const url = `${window.location.origin}/cam-nang/${currentOpenGuide.slug}`;
      try {
        await navigator.clipboard.writeText(url);
        const old = guideCopyLinkBtn.textContent;
        guideCopyLinkBtn.textContent = "✅ Đã chép link SEO!";
        setTimeout(() => { guideCopyLinkBtn.textContent = old; }, 1800);
      } catch {
        window.prompt("Sao chép link bài viết:", url);
      }
    });
  }

  if (guideTryToolBtn) guideTryToolBtn.addEventListener("click", () => switchTab("word"));
  if (guideToServiceBtn) guideToServiceBtn.addEventListener("click", () => switchTab("service"));

  // Step 3 conversion buttons
  const step3GuideBtn = document.getElementById("step3-open-guide-btn");
  const step3ServiceBtn = document.getElementById("step3-open-service-btn");
  if (step3GuideBtn) {
    step3GuideBtn.addEventListener("click", () => {
      switchTab("guide");
      if (allGuides.length) openGuideArticle(allGuides[0]);
    });
  }
  if (step3ServiceBtn) {
    step3ServiceBtn.addEventListener("click", () => switchTab("service"));
  }

  // Service tab helpers: quick-pick package & Samples->Pricing button & Order form
  const ordPackage = document.getElementById("ord-package");
  const ordBox = document.getElementById("service-order-box");
  const samplesToPricingBtn = document.getElementById("samples-to-pricing-btn");
  if (samplesToPricingBtn) {
    samplesToPricingBtn.addEventListener("click", () => {
      const pricingBtn = document.querySelector('.subtab-btn[data-subtab="pricing"]');
      if (pricingBtn) pricingBtn.click();
    });
  }

  // Dynamic Bài Mẫu Library (/static/samples_data.json)
  const sampleGrid = document.getElementById("sample-grid");
  const sampleSearch = document.getElementById("sample-search");
  const sampleCatBar = document.getElementById("sample-cat-bar");
  const sampleCountBadge = document.getElementById("sample-count-badge");
  let allSamples = [];
  let activeSampleSubject = "ALL";

  function renderSampleCards() {
    if (!sampleGrid) return;
    const q = normalizeGuideText(sampleSearch ? sampleSearch.value.trim() : "");
    const filtered = allSamples.filter((s) => {
      if (activeSampleSubject !== "ALL" && s.subject !== activeSampleSubject) return false;
      if (q) {
        const hay = normalizeGuideText(`${s.subject} ${s.title} ${s.desc || ""}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sampleCountBadge) sampleCountBadge.textContent = `${filtered.length} / ${allSamples.length} bài mẫu`;
    sampleGrid.innerHTML = "";
    if (!filtered.length) {
      sampleGrid.innerHTML = '<div class="empty-note" style="grid-column:1/-1;text-align:center;padding:20px;">Không tìm thấy bài mẫu phù hợp. Nhắn Zalo 0934.335.181 để nhận bài theo đề tài riêng!</div>';
      return;
    }
    filtered.forEach((s) => {
      const card = document.createElement("div");
      card.className = "sample-card sample-card-clickable";
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.innerHTML = `
        <span class="sample-vip-corner" aria-label="Bài mẫu VIP">VIP</span>
        <div class="sample-card-top">
          <span class="service-tag">${escapeHtml(s.subject)}</span>
          <span class="sample-meta">${escapeHtml(s.pages || "Chuẩn A4")}</span>
        </div>
        <h4>${escapeHtml(s.title)}</h4>
        <p class="muted">${escapeHtml(s.desc || "Bài tiểu luận mẫu chuẩn A4 đầy đủ bìa, mục lục tự động, bảng biểu và tài liệu tham khảo.")}</p>
        <div class="sample-card-actions">
          <button type="button" class="btn btn-primary btn-sm open-sample-btn">Xem chế độ đọc →</button>
        </div>
      `;
      const openHandler = () => openSampleReader(s);
      card.addEventListener("click", openHandler);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openHandler();
        }
      });
      sampleGrid.appendChild(card);
    });
  }

  // Read-only VIP Sample Reader Modal (with client cache, cold-start auto-retry & Retry button)
  const srModal = document.getElementById("sample-reader-modal");
  const srTitle = document.getElementById("sr-title");
  const srSubject = document.getElementById("sr-subject");
  const srPages = document.getElementById("sr-pages");
  const srDocPaper = document.getElementById("sr-doc-paper");
  const srBody = document.getElementById("sr-body");
  const srCloseBtn = document.getElementById("sr-close-btn");
  const srToPricingBtn = document.getElementById("sr-to-pricing-btn");
  const sampleViewCache = new Map();
  let activeSampleReqId = 0;

  function closeSampleReader() {
    if (srModal) srModal.hidden = true;
    document.body.style.overflow = "";
  }

  async function fetchSampleViewWithRetry(sampleId, retries = 1) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 35000);
      try {
        const res = await fetch(`/api/sample-view/${encodeURIComponent(sampleId)}`, { signal: controller.signal });
        clearTimeout(timer);
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        if (!ct.includes("application/json")) {
          throw new Error("Máy chủ đang khởi động lại, vui lòng thử lại sau vài giây.");
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Không thể tải bài mẫu.");
        return data;
      } catch (err) {
        clearTimeout(timer);
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        throw err;
      }
    }
  }

  async function openSampleReader(sample) {
    if (!srModal || !srDocPaper) return;
    const reqId = ++activeSampleReqId;
    srTitle.textContent = sample.title;
    if (srSubject) srSubject.textContent = sample.subject;
    if (srPages) srPages.textContent = sample.pages || "Chuẩn A4";
    srModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (srBody) srBody.scrollTop = 0;

    if (sampleViewCache.has(sample.id)) {
      srDocPaper.innerHTML = sampleViewCache.get(sample.id);
      return;
    }

    srDocPaper.innerHTML = '<div class="sr-loading">Đang mở chế độ đọc bài mẫu VIP...</div>';
    const slowTimer = setTimeout(() => {
      if (reqId === activeSampleReqId && srDocPaper.querySelector(".sr-loading")) {
        srDocPaper.innerHTML = '<div class="sr-loading">Đang đánh thức máy chủ &amp; tải bài mẫu VIP (mất khoảng 5–15 giây lần đầu)...</div>';
      }
    }, 3500);

    try {
      const data = await fetchSampleViewWithRetry(sample.id, 1);
      clearTimeout(slowTimer);
      if (reqId !== activeSampleReqId) return;
      const html = data.html || '<div class="sr-loading">Bài mẫu đang được cập nhật.</div>';
      sampleViewCache.set(sample.id, html);
      srDocPaper.innerHTML = html;
    } catch (err) {
      clearTimeout(slowTimer);
      if (reqId !== activeSampleReqId) return;
      const msg = err && err.name === "AbortError" ? "Kết nối hơi chậm do máy chủ đang khởi động." : (err.message || "Không thể tải bài mẫu.");
      srDocPaper.innerHTML = `<div class="sr-loading" style="color:#b91c1c;">${escapeHtml(msg)}<div style="margin-top:12px;"><button type="button" id="sr-retry-btn" class="btn btn-primary btn-sm">Thử tải lại</button></div></div>`;
      const retryBtn = document.getElementById("sr-retry-btn");
      if (retryBtn) retryBtn.addEventListener("click", () => openSampleReader(sample));
    }
  }

  // Silently wake Render server when entering Dịch vụ Tiểu Luận so sample reader opens instantly
  navTabs.forEach((btn) => {
    if (btn.dataset.tab === "service") {
      btn.addEventListener("click", () => {
        fetch("/health").catch(() => {});
      });
    }
  });

  if (srCloseBtn) srCloseBtn.addEventListener("click", closeSampleReader);
  if (srModal) {
    srModal.addEventListener("click", (e) => {
      if (e.target === srModal) closeSampleReader();
    });
  }
  if (srToPricingBtn) {
    srToPricingBtn.addEventListener("click", () => {
      closeSampleReader();
      const pricingBtn = document.querySelector('.subtab-btn[data-subtab="pricing"]');
      if (pricingBtn) pricingBtn.click();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (!srModal || srModal.hidden) return;
    if (e.key === "Escape") closeSampleReader();
    if ((e.ctrlKey || e.metaKey) && ["c", "s", "p", "u"].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  });

  function buildSampleSubjects() {
    if (!sampleCatBar) return;
    const counts = new Map();
    allSamples.forEach((s) => counts.set(s.subject, (counts.get(s.subject) || 0) + 1));
    const cats = [{ key: "ALL", label: `Tất cả (${allSamples.length})` }].concat(
      Array.from(counts.entries()).map(([k, c]) => ({ key: k, label: `${k} (${c})` }))
    );
    sampleCatBar.innerHTML = "";
    cats.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cat-chip${activeSampleSubject === c.key ? " active" : ""}`;
      btn.textContent = c.label;
      btn.addEventListener("click", () => {
        activeSampleSubject = c.key;
        sampleCatBar.querySelectorAll(".cat-chip").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        renderSampleCards();
      });
      sampleCatBar.appendChild(btn);
    });
  }

  if (sampleSearch) sampleSearch.addEventListener("input", renderSampleCards);
  if (sampleGrid) {
    fetch("/static/samples_data.json?v=20261220a")
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        allSamples = Array.isArray(list) ? list : [];
        buildSampleSubjects();
        renderSampleCards();
      })
      .catch(() => {
        allSamples = [];
        renderSampleCards();
      });
  }
  document.querySelectorAll(".pick-pkg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (ordPackage && btn.dataset.pkg) ordPackage.value = btn.dataset.pkg;
      if (ordBox) ordBox.scrollIntoView({ behavior: "smooth", block: "center" });
      const cInput = document.getElementById("ord-contact");
      if (cInput) setTimeout(() => cInput.focus(), 350);
    });
  });

  const orderForm = document.getElementById("service-order-form");
  const ordSubmit = document.getElementById("ord-submit");
  const ordStatus = document.getElementById("ord-status");
  if (orderForm) {
    orderForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const contact = (document.getElementById("ord-contact")?.value || "").trim();
      if (!contact) {
        setStatus(ordStatus, "Vui lòng nhập số Zalo hoặc SĐT.", "error");
        return;
      }
      const payload = {
        package: ordPackage ? ordPackage.value : "Tư vấn chung",
        contact,
        school: (document.getElementById("ord-school")?.value || "").trim(),
        deadline: (document.getElementById("ord-deadline")?.value || "").trim(),
        topic: (document.getElementById("ord-topic")?.value || "").trim(),
      };
      ordSubmit.disabled = true;
      setStatus(ordStatus, "Đang gửi yêu cầu tư vấn...");
      try {
        const res = await fetch("/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Không thể gửi yêu cầu.");
        if (navigator.clipboard && data.summary) {
          navigator.clipboard.writeText(`Chào TânSinhViên, mình cần tư vấn: ${data.summary}`).catch(() => {});
        }
        setStatus(ordStatus, "✅ Đã gửi yêu cầu! Mình sẽ liên hệ Zalo sớm nhất (đã chép sẵn tin nhắn nếu bạn muốn bấm Nhắn thẳng Zalo).", "ok");
        orderForm.reset();
      } catch (err) {
        setStatus(ordStatus, err.message || "Có lỗi xảy ra.", "error");
      } finally {
        ordSubmit.disabled = false;
      }
    });
  }

  // Honor initial URL ?tab=guide / ?tab=service / ?tab=social
  const initTab = new URLSearchParams(window.location.search).get("tab");
  if (initTab && tabPanels[initTab]) {
    switchTab(initTab);
  }

  // Feedback star rating & form submission
  let currentRating = 5;
  const starBtns = Array.from(document.querySelectorAll("#star-group .star-btn"));
  const ratingText = document.getElementById("rating-text");
  const fbForm = document.getElementById("feedback-form");
  const fbStatus = document.getElementById("fb-status");
  const fbSubmit = document.getElementById("fb-submit");

  function renderStars(val) {
    currentRating = val;
    starBtns.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.value) <= val);
    });
    if (ratingText) ratingText.textContent = `${val}/5 sao`;
  }

  starBtns.forEach((btn) => {
    btn.addEventListener("click", () => renderStars(Number(btn.dataset.value)));
  });

  if (fbForm) {
    fbForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msgEl = document.getElementById("fb-message");
      const message = msgEl.value.trim();
      if (!message) {
        setStatus(fbStatus, "Vui lòng nhập nội dung góp ý.", "error");
        return;
      }
      fbSubmit.disabled = true;
      setStatus(fbStatus, "Đang gửi góp ý...");
      try {
        const res = await fetch("/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating: currentRating,
            name: document.getElementById("fb-name").value.trim(),
            category: document.getElementById("fb-category").value,
            message,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Không thể gửi góp ý.");
        msgEl.value = "";
        setStatus(fbStatus, "Cảm ơn bạn đã góp ý cho TânSinhViên!", "ok");
      } catch (err) {
        setStatus(fbStatus, err.message || "Có lỗi xảy ra.", "error");
      } finally {
        fbSubmit.disabled = false;
      }
    });
  }
})();
