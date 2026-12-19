/**
 * Visual SVG infographic library & async loader for 50 Cẩm Nang Viết Luận guides.
 * Data source: /static/guides_data.json (shared with FastAPI SSR SEO routes).
 */
(() => {
  const PALETTES = {
    ai_scan: { bg1: "#0f172a", bg2: "#1e3a8a", accent: "#38bdf8", soft: "#e0f2fe", label: "QUÉT DẤU VẾT AI" },
    turnitin_meter: { bg1: "#450a0a", bg2: "#991b1b", accent: "#f87171", soft: "#fee2e2", label: "ANTI-TURNITIN <15%" },
    word_toc: { bg1: "#0c4a6e", bg2: "#0369a1", accent: "#38bdf8", soft: "#e0f2fe", label: "KỸ THUẬT WORD" },
    section_break: { bg1: "#1e1b4b", bg2: "#4338ca", accent: "#a5b4fc", soft: "#e0e7ff", label: "SECTION BREAK A4" },
    a4_margin: { bg1: "#064e3b", bg2: "#047857", accent: "#34d399", soft: "#d1fae5", label: "CHUẨN LỀ A4 ĐH" },
    structure_bar: { bg1: "#172554", bg2: "#1d4ed8", accent: "#60a5fa", soft: "#dbeafe", label: "BỐ CỤC ĐIỂM A+" },
    chart_guide: { bg1: "#134e4a", bg2: "#0f766e", accent: "#2dd4bf", soft: "#ccfbf1", label: "BẢNG & BIỂU ĐỒ" },
    matrix_swot: { bg1: "#3b0764", bg2: "#6d28d9", accent: "#c084fc", soft: "#f3e8ff", label: "MA TRẬN CHIẾN LƯỢC" },
    citation_anatomy: { bg1: "#431407", bg2: "#c2410c", accent: "#fb923c", soft: "#ffedd5", label: "TRÍCH DẪN APA 7" },
    compare_box: { bg1: "#1e293b", bg2: "#334155", accent: "#fbbf24", soft: "#fef3c7", label: "SO SÁNH SAI vs ĐÚNG" },
    workflow: { bg1: "#0f172a", bg2: "#0f766e", accent: "#2dd4bf", soft: "#ccfbf1", label: "QUY TRÌNH THỰC CHIẾN" },
    checklist: { bg1: "#064e3b", bg2: "#15803d", accent: "#4ade80", soft: "#dcfce7", label: "CHECKLIST ĐIỂM CAO" },
    warning: { bg1: "#450a0a", bg2: "#b91c1c", accent: "#fbbf24", soft: "#fef2f2", label: "CẢNH BÁO MẤT ĐIỂM" },
    rubric: { bg1: "#1e1b4b", bg2: "#1d4ed8", accent: "#facc15", soft: "#fef9c3", label: "RUBRIC CHẤM ĐIỂM" },
  };

  function renderIllustration(type) {
    switch (type) {
      case "ai_scan":
        return `
          <rect x="24" y="22" width="160" height="96" rx="10" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.22)"/>
          <rect x="38" y="38" width="90" height="8" rx="4" fill="#38bdf8"/>
          <rect x="38" y="54" width="128" height="6" rx="3" fill="rgba(255,255,255,0.45)"/>
          <rect x="38" y="68" width="112" height="6" rx="3" fill="#f87171"/>
          <rect x="38" y="82" width="120" height="6" rx="3" fill="rgba(255,255,255,0.35)"/>
          <rect x="38" y="96" width="76" height="6" rx="3" fill="#34d399"/>
          <circle cx="255" cy="70" r="38" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="9"/>
          <circle cx="255" cy="70" r="38" fill="none" stroke="#34d399" stroke-width="9" stroke-dasharray="205 240" stroke-linecap="round" transform="rotate(-90 255 70)"/>
          <text x="255" y="67" text-anchor="middle" fill="#ffffff" font-size="18" font-weight="700">&lt;10%</text>
          <text x="255" y="84" text-anchor="middle" fill="#bae6fd" font-size="9" font-weight="600">AI SCORE</text>`;
      case "turnitin_meter":
        return `
          <path d="M 55 102 A 62 62 0 0 1 179 102" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="14" stroke-linecap="round"/>
          <path d="M 55 102 A 62 62 0 0 1 117 40" fill="none" stroke="#4ade80" stroke-width="14" stroke-linecap="round"/>
          <text x="117" y="96" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="700">12%</text>
          <text x="117" y="112" text-anchor="middle" fill="#fecaca" font-size="9">SIMILARITY AN TOÀN</text>
          <rect x="208" y="34" width="106" height="24" rx="6" fill="rgba(239,68,68,0.35)" stroke="#fca5a5"/>
          <text x="261" y="50" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="600">✕ Chép luật: 38%</text>
          <rect x="208" y="72" width="106" height="24" rx="6" fill="rgba(34,197,94,0.32)" stroke="#86efac"/>
          <text x="261" y="88" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="600">✓ Paraphrase: 12%</text>`;
      case "word_toc":
        return `
          <rect x="34" y="20" width="272" height="100" rx="10" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)"/>
          <text x="52" y="42" fill="#7dd3fc" font-size="11" font-weight="700">MỤC LỤC TỰ ĐỘNG (TOC)</text>
          <text x="52" y="62" fill="#ffffff" font-size="10" font-weight="700">CHƯƠNG 1: CƠ SỞ LÝ LUẬN .............. 1</text>
          <text x="66" y="79" fill="#e0f2fe" font-size="9.5">1.1. Khái niệm &amp; phân loại ................... 2</text>
          <text x="52" y="96" fill="#ffffff" font-size="10" font-weight="700">CHƯƠNG 2: THỰC TRẠNG ................ 10</text>
          <text x="66" y="111" fill="#e0f2fe" font-size="9.5">2.1. Phân tích số liệu 2023–2025 ......... 12</text>`;
      case "section_break":
        return `
          <rect x="28" y="26" width="80" height="88" rx="6" fill="rgba(255,255,255,0.12)" stroke="#a5b4fc"/>
          <text x="68" y="54" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700">BÌA</text>
          <text x="68" y="74" text-anchor="middle" fill="#c7d2fe" font-size="9">Ẩn số trang</text>
          <text x="68" y="102" text-anchor="middle" fill="#94a3b8" font-size="9">(trống)</text>
          <rect x="130" y="26" width="80" height="88" rx="6" fill="rgba(255,255,255,0.14)" stroke="#818cf8"/>
          <text x="170" y="54" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700">MỤC LỤC</text>
          <text x="170" y="74" text-anchor="middle" fill="#c7d2fe" font-size="9">Số La Mã</text>
          <text x="170" y="102" text-anchor="middle" fill="#fde047" font-size="11" font-weight="700">i, ii, iii</text>
          <rect x="232" y="26" width="80" height="88" rx="6" fill="rgba(52,211,153,0.22)" stroke="#34d399"/>
          <text x="272" y="54" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700">NỘI DUNG</text>
          <text x="272" y="74" text-anchor="middle" fill="#d1fae5" font-size="9">Số Ả Rập</text>
          <text x="272" y="102" text-anchor="middle" fill="#4ade80" font-size="11" font-weight="700">1, 2, 3...</text>`;
      case "a4_margin":
        return `
          <rect x="92" y="18" width="86" height="104" rx="4" fill="#ffffff" opacity="0.95"/>
          <rect x="112" y="30" width="54" height="80" fill="none" stroke="#059669" stroke-width="1.5" stroke-dasharray="4 3"/>
          <text x="139" y="66" text-anchor="middle" fill="#065f46" font-size="10" font-weight="700">A4</text>
          <text x="139" y="80" text-anchor="middle" fill="#047857" font-size="8.5">TNR 13pt</text>
          <text x="48" y="72" text-anchor="middle" fill="#a7f3d0" font-size="10" font-weight="700">Trái 3.5cm</text>
          <text x="228" y="48" fill="#d1fae5" font-size="10" font-weight="600">• Phải: 2.0 cm</text>
          <text x="228" y="68" fill="#d1fae5" font-size="10" font-weight="600">• Trên/Dưới: 2.5 cm</text>
          <text x="228" y="88" fill="#d1fae5" font-size="10" font-weight="600">• Giãn dòng: 1.5</text>
          <text x="228" y="108" fill="#6ee7b7" font-size="10" font-weight="700">• Thụt dòng: 1.27 cm</text>`;
      case "structure_bar":
        return `
          <text x="34" y="42" fill="#bfdbfe" font-size="10.5" font-weight="700">TỶ LỆ DUNG LƯỢNG CHUẨN TIỂU LUẬN</text>
          <rect x="34" y="54" width="68" height="32" rx="6" fill="#60a5fa"/>
          <text x="68" y="74" text-anchor="middle" fill="#0f172a" font-size="10.5" font-weight="700">Ch.1 · 25%</text>
          <rect x="106" y="54" width="128" height="32" rx="6" fill="#34d399"/>
          <text x="170" y="74" text-anchor="middle" fill="#064e3b" font-size="10.5" font-weight="700">Ch.2 Thực trạng · 45%</text>
          <rect x="238" y="54" width="76" height="32" rx="6" fill="#fbbf24"/>
          <text x="276" y="74" text-anchor="middle" fill="#451a03" font-size="10.5" font-weight="700">Ch.3 · 30%</text>
          <text x="174" y="108" text-anchor="middle" fill="#dbeafe" font-size="9.5">Lý luận gọn → Thực trạng sâu → Giải pháp khớp 1-1</text>`;
      case "chart_guide":
        return `
          <line x1="42" y1="106" x2="200" y2="106" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
          <rect x="56" y="72" width="26" height="34" rx="4" fill="#5eead4"/>
          <rect x="96" y="52" width="26" height="54" rx="4" fill="#2dd4bf"/>
          <rect x="136" y="34" width="26" height="72" rx="4" fill="#14b8a6"/>
          <polyline points="69,66 109,46 149,28" fill="none" stroke="#fde047" stroke-width="2.5"/>
          <circle cx="69" cy="66" r="4" fill="#fde047"/><circle cx="109" cy="46" r="4" fill="#fde047"/><circle cx="149" cy="28" r="4" fill="#fde047"/>
          <text x="218" y="48" fill="#ffffff" font-size="10.5" font-weight="700">QUY TẮC VÀNG</text>
          <text x="218" y="68" fill="#ccfbf1" font-size="9.5">• Tên Bảng: PHÍA TRÊN</text>
          <text x="218" y="86" fill="#ccfbf1" font-size="9.5">• Tên Hình: PHÍA DƯỚI</text>
          <text x="218" y="104" fill="#fde047" font-size="9.5">• Bắt buộc có dòng Nguồn</text>`;
      case "matrix_swot":
        return `
          <rect x="54" y="20" width="112" height="46" rx="6" fill="rgba(52,211,153,0.28)" stroke="#6ee7b7"/>
          <text x="110" y="47" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">S · Điểm mạnh (IFE)</text>
          <rect x="174" y="20" width="112" height="46" rx="6" fill="rgba(248,113,113,0.28)" stroke="#fca5a5"/>
          <text x="230" y="47" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">W · Điểm yếu (IFE)</text>
          <rect x="54" y="74" width="112" height="46" rx="6" fill="rgba(56,189,248,0.28)" stroke="#7dd3fc"/>
          <text x="110" y="101" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">O · Cơ hội (EFE)</text>
          <rect x="174" y="74" width="112" height="46" rx="6" fill="rgba(251,191,36,0.28)" stroke="#fde047"/>
          <text x="230" y="101" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">T · Thách thức (EFE)</text>`;
      case "citation_anatomy":
        return `
          <rect x="26" y="34" width="66" height="34" rx="6" fill="#fb923c"/>
          <text x="59" y="55" text-anchor="middle" fill="#431407" font-size="10" font-weight="700">Tác giả</text>
          <rect x="98" y="34" width="54" height="34" rx="6" fill="#fdba74"/>
          <text x="125" y="55" text-anchor="middle" fill="#431407" font-size="10" font-weight="700">(Năm)</text>
          <rect x="158" y="34" width="84" height="34" rx="6" fill="#fde047"/>
          <text x="200" y="55" text-anchor="middle" fill="#422006" font-size="10" font-weight="700">Tên tài liệu</text>
          <rect x="248" y="34" width="68" height="34" rx="6" fill="#86efac"/>
          <text x="282" y="55" text-anchor="middle" fill="#052e16" font-size="10" font-weight="700">NXB / URL</text>
          <text x="170" y="96" text-anchor="middle" fill="#ffedd5" font-size="10">Khớp 100% trích dẫn trong bài ↔ Danh mục TLTK</text>`;
      case "warning":
        return `
          <polygon points="104,26 154,110 54,110" fill="rgba(251,191,36,0.25)" stroke="#fbbf24" stroke-width="3"/>
          <text x="104" y="94" text-anchor="middle" fill="#fbbf24" font-size="36" font-weight="800">!</text>
          <text x="176" y="52" fill="#ffffff" font-size="12" font-weight="700">CẢNH BÁO LỖI NẶNG</text>
          <text x="176" y="74" fill="#fecaca" font-size="10">Tránh mất điểm oan hoặc</text>
          <text x="176" y="92" fill="#fecaca" font-size="10">bị đánh dấu vi phạm học thuật</text>`;
      case "rubric":
        return `
          <text x="36" y="40" fill="#fef08a" font-size="10.5" font-weight="700">THANG ĐIỂM RUBRIC TIỂU LUẬN</text>
          <text x="36" y="64" fill="#ffffff" font-size="9.5">Nội dung &amp; Số liệu</text>
          <rect x="148" y="54" width="150" height="12" rx="6" fill="rgba(255,255,255,0.18)"/><rect x="148" y="54" width="132" height="12" rx="6" fill="#4ade80"/>
          <text x="36" y="86" fill="#ffffff" font-size="9.5">Giải pháp &amp; Logic</text>
          <rect x="148" y="76" width="150" height="12" rx="6" fill="rgba(255,255,255,0.18)"/><rect x="148" y="76" width="114" height="12" rx="6" fill="#60a5fa"/>
          <text x="36" y="108" fill="#ffffff" font-size="9.5">Format &amp; Trích dẫn</text>
          <rect x="148" y="98" width="150" height="12" rx="6" fill="rgba(255,255,255,0.18)"/><rect x="148" y="98" width="96" height="12" rx="6" fill="#facc15"/>`;
      case "checklist":
        return `
          <rect x="40" y="24" width="260" height="92" rx="10" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.22)"/>
          <text x="62" y="50" fill="#4ade80" font-size="11" font-weight="700">✓  Kiểm tra bố cục &amp; thông số chuẩn</text>
          <text x="62" y="74" fill="#4ade80" font-size="11" font-weight="700">✓  Soát trích dẫn, bảng biểu, số trang</text>
          <text x="62" y="98" fill="#86efac" font-size="11" font-weight="700">✓  Xuất PDF kiểm chứng trước khi nộp</text>`;
      case "workflow":
        return `
          <rect x="26" y="46" width="62" height="44" rx="8" fill="rgba(255,255,255,0.16)" stroke="#5eead4"/>
          <text x="57" y="72" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700">1. Dàn ý</text>
          <text x="98" y="72" text-anchor="middle" fill="#5eead4" font-size="14">→</text>
          <rect x="108" y="46" width="62" height="44" rx="8" fill="rgba(255,255,255,0.16)" stroke="#5eead4"/>
          <text x="139" y="72" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700">2. Dữ liệu</text>
          <text x="180" y="72" text-anchor="middle" fill="#5eead4" font-size="14">→</text>
          <rect x="190" y="46" width="62" height="44" rx="8" fill="rgba(255,255,255,0.16)" stroke="#5eead4"/>
          <text x="221" y="72" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700">3. Viết bài</text>
          <text x="262" y="72" text-anchor="middle" fill="#5eead4" font-size="14">→</text>
          <rect x="272" y="46" width="46" height="44" rx="8" fill="#2dd4bf"/>
          <text x="295" y="72" text-anchor="middle" fill="#0f172a" font-size="10" font-weight="800">A+</text>`;
      default: // compare_box
        return `
          <rect x="28" y="28" width="134" height="84" rx="8" fill="rgba(239,68,68,0.25)" stroke="#f87171"/>
          <text x="95" y="54" text-anchor="middle" fill="#fca5a5" font-size="11" font-weight="700">✕ LỖI THƯỜNG GẶP</text>
          <text x="95" y="76" text-anchor="middle" fill="#ffffff" font-size="9.5">Dễ bị trừ điểm oan</text>
          <text x="95" y="94" text-anchor="middle" fill="#fecaca" font-size="9">hoặc đánh giá thấp</text>
          <rect x="178" y="28" width="134" height="84" rx="8" fill="rgba(34,197,94,0.25)" stroke="#4ade80"/>
          <text x="245" y="54" text-anchor="middle" fill="#86efac" font-size="11" font-weight="700">✓ CÁCH SỬA CHUẨN</text>
          <text x="245" y="76" text-anchor="middle" fill="#ffffff" font-size="9.5">Sắc gọn, học thuật</text>
          <text x="245" y="94" text-anchor="middle" fill="#dcfce7" font-size="9">giảng viên chấm cao</text>`;
    }
  }

  window.getGuideSvg = function getGuideSvg(visualType, id) {
    const p = PALETTES[visualType] || PALETTES.compare_box;
    const gradId = `g_${visualType}_${id || 0}`;
    return `
      <svg viewBox="0 0 340 140" xmlns="http://www.w3.org/2000/svg" class="guide-svg-visual" role="img" aria-label="${p.label}">
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${p.bg1}"/>
            <stop offset="100%" stop-color="${p.bg2}"/>
          </linearGradient>
        </defs>
        <rect width="340" height="140" rx="10" fill="url(#${gradId})"/>
        ${renderIllustration(visualType)}
        <rect x="12" y="10" width="92" height="18" rx="9" fill="rgba(0,0,0,0.38)"/>
        <text x="58" y="22.5" text-anchor="middle" fill="#ffffff" font-size="8.5" font-weight="700">CẨM NANG #${id || 1}</text>
      </svg>`;
  };

  let _cachedPromise = null;
  window.loadCamNangArticles = function loadCamNangArticles() {
    if (!_cachedPromise) {
      _cachedPromise = fetch("/static/guides_data.json?v=20261219c")
        .then((r) => {
          if (!r.ok) throw new Error("Không tải được danh sách cẩm nang.");
          return r.json();
        })
        .then((arr) => {
          window.CAM_NANG_ARTICLES = Array.isArray(arr) ? arr : [];
          return window.CAM_NANG_ARTICLES;
        })
        .catch(() => {
          window.CAM_NANG_ARTICLES = [];
          return [];
        });
    }
    return _cachedPromise;
  };
})();
