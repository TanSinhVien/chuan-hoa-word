/**
 * Editorial photo thumbnail mapper & async loader for 50+ Skill Tiểu Luận Thực Chiến.
 * Data source: /static/guides_data.json (shared with FastAPI SSR SEO routes).
 */
(() => {
  const VISUAL_TO_PHOTO = {
    ai_scan: "ai.jpg",
    turnitin_meter: "turnitin.jpg",
    citation_anatomy: "turnitin.jpg",
    warning: "turnitin.jpg",
    word_toc: "word.jpg",
    section_break: "word.jpg",
    a4_margin: "word.jpg",
    checklist: "word.jpg",
    structure_bar: "structure.jpg",
    rubric: "structure.jpg",
    compare_box: "ai.jpg",
    chart_guide: "data.jpg",
    matrix_swot: "strategy.jpg",
    workflow: "team.jpg",
  };

  const TAG_TO_PHOTO = {
    "Chống lộ AI": "ai.jpg",
    "Anti-Turnitin": "turnitin.jpg",
    "Trích dẫn & TLTK": "turnitin.jpg",
    "Kỹ thuật Word": "word.jpg",
    "Format chuẩn A4": "word.jpg",
    "Cấu trúc bài luận": "structure.jpg",
    "Trình bày học thuật": "data.jpg",
    "Số liệu & Mô hình": "data.jpg",
    "Phân tích chiến lược": "strategy.jpg",
    "Phân tích chuyên ngành": "strategy.jpg",
    "Nhóm & Bảo vệ": "team.jpg",
  };

  window.getGuidePhotoPath = function getGuidePhotoPath(visualType, tag) {
    const file = (tag && TAG_TO_PHOTO[tag]) || VISUAL_TO_PHOTO[visualType] || "structure.jpg";
    return `/static/guide-thumbs/${file}`;
  };

  window.getGuideSvg = function getGuideSvg(visualType, id, tag, title) {
    const src = window.getGuidePhotoPath(visualType, tag);
    const num = String(id || 1).padStart(2, "0");
    const safeAlt = String(title || `Cẩm nang số ${num}`).replace(/"/g, "&quot;");
    return `
      <div class="guide-photo-wrap">
        <img src="${src}" alt="${safeAlt}" loading="lazy" decoding="async" />
        <span class="guide-num-pill">Số ${num}</span>
      </div>`;
  };

  let _cachedPromise = null;
  window.loadCamNangArticles = function loadCamNangArticles() {
    if (!_cachedPromise) {
      _cachedPromise = fetch("/static/guides_data.json?v=20261219d")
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
