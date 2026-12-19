/**
 * 50 Unique, Content-Matched 2D Editorial Illustrations for "50+ Skill Tiểu Luận Thực Chiến".
 * Bright paper/pastel academic aesthetic — zero duplicate images, zero dark tech clutter.
 */
(() => {
  // Light, warm academic paper palettes (rotated softly by topic group)
  const BG_THEMES = {
    ai: { bg: "#f5f3ff", border: "#ddd6fe", accent: "#6d28d9", soft: "#ede9fe" },
    turnitin: { bg: "#fff1f2", border: "#fecdd3", accent: "#be123c", soft: "#ffe4e6" },
    cite: { bg: "#fff7ed", border: "#fed7aa", accent: "#c2410c", soft: "#ffedd5" },
    word: { bg: "#eff6ff", border: "#bfdbfe", accent: "#1d4ed8", soft: "#dbeafe" },
    format: { bg: "#ecfdf5", border: "#a7f3d0", accent: "#047857", soft: "#d1fae5" },
    struct: { bg: "#f0f9ff", border: "#bae6fd", accent: "#0369a1", soft: "#e0f2fe" },
    data: { bg: "#f0fdfa", border: "#99f6e4", accent: "#0f766e", soft: "#ccfbf1" },
    strat: { bg: "#fefce8", border: "#fde68a", accent: "#a16207", soft: "#fef9c3" },
    team: { bg: "#faf5ff", border: "#e9d5ff", accent: "#7e22ce", soft: "#f3e8ff" },
  };

  function getTheme(id) {
    if (id <= 8) return BG_THEMES.ai;
    if (id === 9 || id === 10 || id === 11 || id === 16) return BG_THEMES.turnitin;
    if (id >= 12 && id <= 15) return BG_THEMES.cite;
    if (id === 19 || id === 26 || id === 46) return BG_THEMES.format;
    if (id >= 17 && id <= 25) return BG_THEMES.word;
    if ((id >= 27 && id <= 34) || id === 47 || id === 49 || id === 50) return BG_THEMES.struct;
    if (id === 35 || (id >= 38 && id <= 41)) return BG_THEMES.data;
    if (id === 36 || id === 37 || id === 42) return BG_THEMES.strat;
    return BG_THEMES.team;
  }

  // Every single ID 1..50 has a bespoke 2D illustration directly depicting that article's exact lesson
  function drawScene(id) {
    switch (Number(id)) {
      case 1: // Giảm AI <10%, 7 dấu vết
        return `
          <rect x="40" y="28" width="146" height="124" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <rect x="54" y="46" width="60" height="8" rx="4" fill="#cbd5e1"/>
          <rect x="54" y="64" width="114" height="7" rx="3" fill="#e2e8f0"/>
          <rect x="54" y="79" width="46" height="16" rx="4" fill="#fee2e2" stroke="#ef4444"/>
          <text x="77" y="91" text-anchor="middle" fill="#b91c1c" font-size="10" font-weight="700">— bold</text>
          <rect x="108" y="83" width="60" height="7" rx="3" fill="#e2e8f0"/>
          <rect x="54" y="105" width="108" height="7" rx="3" fill="#e2e8f0"/>
          <rect x="54" y="121" width="84" height="7" rx="3" fill="#dcfce7"/>
          <circle cx="256" cy="90" r="44" fill="#fff" stroke="#dcfce7" stroke-width="10"/>
          <circle cx="256" cy="90" r="44" fill="none" stroke="#16a34a" stroke-width="10" stroke-dasharray="235 280" stroke-linecap="round" transform="rotate(-90 256 90)"/>
          <text x="256" y="88" text-anchor="middle" fill="#15803d" font-size="20" font-weight="800">&lt;10%</text>
          <text x="256" y="106" text-anchor="middle" fill="#64748b" font-size="10" font-weight="700">MỨC AI AN TOÀN</text>`;
      case 2: // Tự viết vẫn dính 40% AI (Perplexity / Burstiness)
        return `
          <rect x="34" y="34" width="132" height="114" rx="10" fill="#fff" stroke="#fecaca" stroke-width="1.5"/>
          <text x="100" y="54" text-anchor="middle" fill="#b91c1c" font-size="10.5" font-weight="700">Câu đều tăm tắp (AI)</text>
          <rect x="50" y="68" width="96" height="9" rx="4" fill="#fca5a5"/>
          <rect x="50" y="85" width="94" height="9" rx="4" fill="#fca5a5"/>
          <rect x="50" y="102" width="98" height="9" rx="4" fill="#fca5a5"/>
          <rect x="50" y="119" width="95" height="9" rx="4" fill="#fca5a5"/>
          <rect x="184" y="34" width="142" height="114" rx="10" fill="#fff" stroke="#86efac" stroke-width="1.5"/>
          <text x="255" y="54" text-anchor="middle" fill="#15803d" font-size="10.5" font-weight="700">Nhịp ngắn–dài (Người)</text>
          <rect x="200" y="68" width="54" height="9" rx="4" fill="#4ade80"/>
          <rect x="200" y="85" width="112" height="9" rx="4" fill="#22c55e"/>
          <rect x="200" y="102" width="38" height="9" rx="4" fill="#4ade80"/>
          <rect x="200" y="119" width="96" height="9" rx="4" fill="#22c55e"/>`;
      case 3: // 12 cụm từ ChatGPT lặp
        return `
          <rect x="44" y="30" width="272" height="120" rx="12" fill="#fff" stroke="#ddd6fe" stroke-width="1.5"/>
          <rect x="60" y="48" width="128" height="24" rx="6" fill="#fee2e2"/>
          <text x="124" y="64" text-anchor="middle" fill="#b91c1c" font-size="10.5" font-weight="700" text-decoration="line-through">Trong bối cảnh...</text>
          <rect x="198" y="48" width="102" height="24" rx="6" fill="#fee2e2"/>
          <text x="249" y="64" text-anchor="middle" fill="#b91c1c" font-size="10.5" font-weight="700" text-decoration="line-through">Chìa khóa vàng</text>
          <rect x="60" y="82" width="144" height="24" rx="6" fill="#fee2e2"/>
          <text x="132" y="98" text-anchor="middle" fill="#b91c1c" font-size="10.5" font-weight="700" text-decoration="line-through">Không thể phủ nhận...</text>
          <rect x="214" y="82" width="86" height="24" rx="6" fill="#dcfce7" stroke="#4ade80"/>
          <text x="257" y="98" text-anchor="middle" fill="#15803d" font-size="10.5" font-weight="800">✓ Số liệu thật</text>
          <text x="180" y="132" text-anchor="middle" fill="#6d28d9" font-size="11" font-weight="700">Ctrl + H · Xóa sạch 12 cụm sáo trong 15 phút</text>`;
      case 4: // Quy trình 4 bước dùng AI đúng chuẩn
        return `
          <rect x="26" y="54" width="66" height="72" rx="10" fill="#fff" stroke="#a78bfa" stroke-width="1.5"/>
          <text x="59" y="82" text-anchor="middle" fill="#6d28d9" font-size="15" font-weight="800">01</text>
          <text x="59" y="102" text-anchor="middle" fill="#334155" font-size="10" font-weight="700">Gợi dàn ý</text>
          <text x="101" y="95" text-anchor="middle" fill="#7c3aed" font-size="15">→</text>
          <rect x="110" y="54" width="66" height="72" rx="10" fill="#fff" stroke="#a78bfa" stroke-width="1.5"/>
          <text x="143" y="82" text-anchor="middle" fill="#6d28d9" font-size="15" font-weight="800">02</text>
          <text x="143" y="102" text-anchor="middle" fill="#334155" font-size="10" font-weight="700">Tự tra nguồn</text>
          <text x="185" y="95" text-anchor="middle" fill="#7c3aed" font-size="15">→</text>
          <rect x="194" y="54" width="66" height="72" rx="10" fill="#fff" stroke="#a78bfa" stroke-width="1.5"/>
          <text x="227" y="82" text-anchor="middle" fill="#6d28d9" font-size="15" font-weight="800">03</text>
          <text x="227" y="102" text-anchor="middle" fill="#334155" font-size="10" font-weight="700">Tự viết ý</text>
          <text x="269" y="95" text-anchor="middle" fill="#7c3aed" font-size="15">→</text>
          <rect x="278" y="54" width="58" height="72" rx="10" fill="#6d28d9"/>
          <text x="307" y="86" text-anchor="middle" fill="#fff" font-size="15" font-weight="800">04</text>
          <text x="307" y="104" text-anchor="middle" fill="#ede9fe" font-size="9.5" font-weight="700">Soát lỗi</text>`;
      case 5: // AI bịa TLTK (Hallucination 404)
        return `
          <rect x="46" y="34" width="174" height="112" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <text x="62" y="58" fill="#0f172a" font-size="11" font-weight="700">Tài liệu tham khảo:</text>
          <rect x="62" y="68" width="138" height="7" rx="3" fill="#e2e8f0"/>
          <rect x="62" y="84" width="122" height="7" rx="3" fill="#fecaca"/>
          <rect x="62" y="102" width="116" height="24" rx="5" fill="#fee2e2" stroke="#ef4444" stroke-dasharray="3 2"/>
          <text x="120" y="118" text-anchor="middle" fill="#b91c1c" font-size="10.5" font-weight="800">404 NGUỒN ẢO!</text>
          <circle cx="268" cy="82" r="30" fill="#fff" stroke="#6d28d9" stroke-width="5"/>
          <line x1="290" y1="104" x2="314" y2="128" stroke="#6d28d9" stroke-width="7" stroke-linecap="round"/>
          <text x="268" y="88" text-anchor="middle" fill="#ef4444" font-size="22" font-weight="800">?</text>`;
      case 6: // Không dùng tool Spin/Paraphrase tự động
        return `
          <rect x="34" y="42" width="122" height="96" rx="10" fill="#fff" stroke="#fca5a5" stroke-width="1.5"/>
          <text x="95" y="66" text-anchor="middle" fill="#b91c1c" font-size="10" font-weight="800">✕ TOOL SPIN TỰ ĐỘNG</text>
          <text x="95" y="90" text-anchor="middle" fill="#475569" font-size="10">"Doanh thu thuần"</text>
          <text x="95" y="106" text-anchor="middle" fill="#ef4444" font-size="11">↓</text>
          <text x="95" y="124" text-anchor="middle" fill="#b91c1c" font-size="10" font-weight="700">"Thu nhập sạch" (?)</text>
          <rect x="184" y="42" width="142" height="96" rx="10" fill="#fff" stroke="#4ade80" stroke-width="1.5"/>
          <text x="255" y="66" text-anchor="middle" fill="#15803d" font-size="10" font-weight="800">✓ DEEP PARAPHRASE</text>
          <text x="255" y="92" text-anchor="middle" fill="#0f172a" font-size="10.5" font-weight="600">Giữ thuật ngữ gốc</text>
          <text x="255" y="114" text-anchor="middle" fill="#16a34a" font-size="10.5" font-weight="700">Đổi cấu trúc câu</text>`;
      case 7: // 5 kiểu xưng hô sai chuẩn học thuật
        return `
          <rect x="36" y="34" width="142" height="54" rx="12" fill="#fee2e2" stroke="#fca5a5"/>
          <text x="107" y="57" text-anchor="middle" fill="#991b1b" font-size="11" font-weight="700">"Theo em thấy thì..."</text>
          <text x="107" y="75" text-anchor="middle" fill="#dc2626" font-size="9.5">✕ Văn nói / cảm tính</text>
          <rect x="172" y="96" width="154" height="54" rx="12" fill="#dcfce7" stroke="#4ade80"/>
          <text x="249" y="119" text-anchor="middle" fill="#166534" font-size="11" font-weight="700">"Kết quả cho thấy..."</text>
          <text x="249" y="137" text-anchor="middle" fill="#15803d" font-size="9.5">✓ Ngôi thứ 3 khách quan</text>
          <path d="M186 60 Q235 60 235 90" fill="none" stroke="#6d28d9" stroke-width="2.5" stroke-dasharray="4 3"/>`;
      case 8: // Cấu trúc đoạn PEEL
        return `
          <rect x="44" y="28" width="272" height="26" rx="7" fill="#6d28d9"/>
          <text x="60" y="45" fill="#fff" font-size="11" font-weight="700">P · Point — Câu chủ đề nêu thẳng luận điểm</text>
          <rect x="44" y="60" width="272" height="26" rx="7" fill="#2563eb"/>
          <text x="60" y="77" fill="#fff" font-size="11" font-weight="700">E · Evidence — Số liệu &amp; bằng chứng cụ thể</text>
          <rect x="44" y="92" width="272" height="26" rx="7" fill="#0d9488"/>
          <text x="60" y="109" fill="#fff" font-size="11" font-weight="700">E · Explanation — Phân tích ý nghĩa &amp; nguyên nhân</text>
          <rect x="44" y="124" width="272" height="26" rx="7" fill="#16a34a"/>
          <text x="60" y="141" fill="#fff" font-size="11" font-weight="700">L · Link — Kết nối mượt sang đoạn kế tiếp</text>`;
      case 9: // Giảm đạo văn Turnitin <15%
        return `
          <path d="M 60 128 A 74 74 0 0 1 208 128" fill="none" stroke="#fecdd3" stroke-width="16" stroke-linecap="round"/>
          <path d="M 60 128 A 74 74 0 0 1 124 55" fill="none" stroke="#16a34a" stroke-width="16" stroke-linecap="round"/>
          <text x="134" y="114" text-anchor="middle" fill="#15803d" font-size="26" font-weight="800">12%</text>
          <text x="134" y="134" text-anchor="middle" fill="#64748b" font-size="10" font-weight="700">TURNITIN AN TOÀN</text>
          <rect x="226" y="46" width="102" height="32" rx="8" fill="#fff" stroke="#fda4af"/>
          <text x="277" y="66" text-anchor="middle" fill="#be123c" font-size="11" font-weight="700">Trước: 34%</text>
          <rect x="226" y="92" width="102" height="32" rx="8" fill="#dcfce7" stroke="#4ade80"/>
          <text x="277" y="112" text-anchor="middle" fill="#15803d" font-size="11" font-weight="800">Sau: &lt;15%</text>`;
      case 10: // Trích dẫn văn bản Luật không bị bôi đỏ
        return `
          <rect x="42" y="32" width="124" height="116" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <rect x="56" y="48" width="96" height="14" rx="4" fill="#fee2e2"/>
          <text x="104" y="59" text-anchor="middle" fill="#b91c1c" font-size="9.5" font-weight="700">Chép nguyên Điều...</text>
          <rect x="56" y="68" width="96" height="12" rx="3" fill="#fecaca"/>
          <rect x="56" y="86" width="84" height="12" rx="3" fill="#fecaca"/>
          <text x="104" y="128" text-anchor="middle" fill="#dc2626" font-size="10" font-weight="700">✕ Đỏ rực Turnitin</text>
          <text x="180" y="96" text-anchor="middle" fill="#be123c" font-size="18" font-weight="800">→</text>
          <rect x="196" y="32" width="124" height="116" rx="10" fill="#fff" stroke="#4ade80" stroke-width="1.5"/>
          <text x="258" y="58" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="800">⚖️ Luật DN 2020</text>
          <text x="258" y="78" text-anchor="middle" fill="#334155" font-size="10">Tóm lược Điều 4</text>
          <text x="258" y="96" text-anchor="middle" fill="#334155" font-size="10">+ Bình luận thực tế</text>
          <text x="258" y="128" text-anchor="middle" fill="#15803d" font-size="10" font-weight="800">✓ Chuẩn pháp lý</text>`;
      case 11: // Bẫy Tự đạo văn & No Repository
        return `
          <rect x="52" y="34" width="256" height="112" rx="14" fill="#fff" stroke="#fda4af" stroke-width="1.5"/>
          <rect x="74" y="52" width="212" height="34" rx="8" fill="#dcfce7" stroke="#22c55e" stroke-width="1.5"/>
          <text x="180" y="74" text-anchor="middle" fill="#15803d" font-size="12.5" font-weight="800">🛡️ NO REPOSITORY (Không lưu bài)</text>
          <text x="180" y="108" text-anchor="middle" fill="#be123c" font-size="10.5" font-weight="700">✕ Cẩn thận tài khoản lưu kho → Trùng 100%!</text>
          <text x="180" y="128" text-anchor="middle" fill="#64748b" font-size="10">Luôn kiểm tra cài đặt trước khi check nháp</text>`;
      case 12: // APA 7 trong 5 phút
        return `
          <text x="180" y="48" text-anchor="middle" fill="#9a3412" font-size="12" font-weight="800">CÔNG THỨC 4 PHẦN CHUẨN APA 7</text>
          <rect x="28" y="64" width="72" height="44" rx="8" fill="#fb923c"/>
          <text x="64" y="90" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">Tác giả</text>
          <rect x="108" y="64" width="60" height="44" rx="8" fill="#f97316"/>
          <text x="138" y="90" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">(Năm)</text>
          <rect x="176" y="64" width="84" height="44" rx="8" fill="#ea580c"/>
          <text x="218" y="90" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">Tên tài liệu</text>
          <rect x="268" y="64" width="64" height="44" rx="8" fill="#16a34a"/>
          <text x="300" y="90" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">Nguồn</text>
          <text x="180" y="134" text-anchor="middle" fill="#7c2d12" font-size="10.5" font-weight="600">Sắp xếp A–Z · Hanging Indent 1.27 cm</text>`;
      case 13: // Trực tiếp vs Gián tiếp (Ngoặc kép)
        return `
          <rect x="34" y="34" width="140" height="112" rx="12" fill="#fff" stroke="#fdba74" stroke-width="1.5"/>
          <text x="104" y="74" text-anchor="middle" fill="#ea580c" font-size="36" font-weight="800">“ ”</text>
          <text x="104" y="102" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="700">Trích trực tiếp</text>
          <text x="104" y="122" text-anchor="middle" fill="#64748b" font-size="10">Bắt buộc ngoặc kép + (tr. XX)</text>
          <rect x="186" y="34" width="140" height="112" rx="12" fill="#fff" stroke="#86efac" stroke-width="1.5"/>
          <text x="256" y="72" text-anchor="middle" fill="#16a34a" font-size="24" font-weight="800">⇄</text>
          <text x="256" y="102" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="700">Trích gián tiếp</text>
          <text x="256" y="122" text-anchor="middle" fill="#64748b" font-size="10">Viết lại ý + (Tác giả, Năm)</text>`;
      case 14: // Zotero / Word References tự động
        return `
          <rect x="44" y="42" width="76" height="96" rx="12" fill="#dc2626"/>
          <text x="82" y="102" text-anchor="middle" fill="#fff" font-size="44" font-weight="800">Z</text>
          <text x="142" y="95" text-anchor="middle" fill="#ea580c" font-size="20" font-weight="800">→</text>
          <rect x="164" y="34" width="152" height="112" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <text x="180" y="58" fill="#1d4ed8" font-size="11" font-weight="800">Word References</text>
          <text x="180" y="80" fill="#334155" font-size="10">[1] Tự đánh số 1–50</text>
          <text x="180" y="100" fill="#334155" font-size="10">[2] Đổi APA ↔ IEEE 1 click</text>
          <text x="180" y="120" fill="#16a34a" font-size="10" font-weight="700">[3] Tự xuất danh mục A–Z</text>`;
      case 15: // 6 nguồn tìm tài liệu uy tín
        return `
          <rect x="36" y="34" width="136" height="32" rx="8" fill="#fff" stroke="#93c5fd"/>
          <text x="104" y="54" text-anchor="middle" fill="#1d4ed8" font-size="11" font-weight="700">🎓 Google Scholar</text>
          <rect x="188" y="34" width="136" height="32" rx="8" fill="#fff" stroke="#86efac"/>
          <text x="256" y="54" text-anchor="middle" fill="#15803d" font-size="11" font-weight="700">🏛️ site:gov.vn</text>
          <rect x="36" y="76" width="136" height="32" rx="8" fill="#fff" stroke="#fdba74"/>
          <text x="104" y="96" text-anchor="middle" fill="#c2410c" font-size="11" font-weight="700">📚 VJOL Tạp chí VN</text>
          <rect x="188" y="76" width="136" height="32" rx="8" fill="#fff" stroke="#c4b5fd"/>
          <text x="256" y="96" text-anchor="middle" fill="#6d28d9" font-size="11" font-weight="700">📊 GSO / World Bank</text>
          <text x="180" y="136" text-anchor="middle" fill="#b91c1c" font-size="10.5" font-weight="700">✕ Tránh trích trực tiếp Wikipedia &amp; blog rác</text>`;
      case 16: // Né 3 mẹo lách Turnitin bẩn
        return `
          <polygon points="94,36 144,126 44,126" fill="#fef2f2" stroke="#dc2626" stroke-width="3.5"/>
          <text x="94" y="110" text-anchor="middle" fill="#dc2626" font-size="38" font-weight="900">!</text>
          <rect x="166" y="38" width="154" height="102" rx="10" fill="#fff" stroke="#fecaca" stroke-width="1.5"/>
          <text x="180" y="62" fill="#991b1b" font-size="11" font-weight="800">TURNITIN CỜ ĐỎ:</text>
          <text x="180" y="84" fill="#475569" font-size="10">✕ Chèn chữ màu trắng</text>
          <text x="180" y="104" fill="#475569" font-size="10">✕ Đổi bảng mã Cyrillic</text>
          <text x="180" y="124" fill="#475569" font-size="10">✕ Chụp ảnh dán văn bản</text>`;
      case 17: // Mục lục tự động & Navigation Pane
        return `
          <rect x="34" y="28" width="96" height="124" rx="8" fill="#dbeafe" stroke="#60a5fa"/>
          <text x="82" y="48" text-anchor="middle" fill="#1e40af" font-size="9.5" font-weight="800">NAVIGATION</text>
          <text x="44" y="68" fill="#1e3a8a" font-size="9" font-weight="700">▾ Chương 1</text>
          <text x="52" y="84" fill="#3b82f6" font-size="8.5">1.1 Khái niệm</text>
          <text x="44" y="102" fill="#1e3a8a" font-size="9" font-weight="700">▾ Chương 2</text>
          <text x="52" y="118" fill="#3b82f6" font-size="8.5">2.1 Thực trạng</text>
          <rect x="142" y="28" width="184" height="124" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <text x="234" y="48" text-anchor="middle" fill="#0f172a" font-size="10.5" font-weight="800">MỤC LỤC TỰ ĐỘNG</text>
          <text x="156" y="72" fill="#334155" font-size="9.5" font-weight="700">CHƯƠNG 1 ............... 1</text>
          <text x="164" y="90" fill="#64748b" font-size="9">1.1 Khái niệm ............ 2</text>
          <text x="156" y="108" fill="#334155" font-size="9.5" font-weight="700">CHƯƠNG 2 ............... 9</text>
          <text x="234" y="136" text-anchor="middle" fill="#16a34a" font-size="9.5" font-weight="700">✓ Bấm F9 cập nhật 60 giây</text>`;
      case 18: // Section Break Bìa - La Mã - Ả Rập
        return `
          <rect x="30" y="34" width="88" height="112" rx="8" fill="#fff" stroke="#94a3b8" stroke-width="1.5"/>
          <text x="74" y="64" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="800">BÌA</text>
          <text x="74" y="86" text-anchor="middle" fill="#64748b" font-size="9.5">Section 1</text>
          <text x="74" y="128" text-anchor="middle" fill="#94a3b8" font-size="10">(Ẩn số)</text>
          <rect x="136" y="34" width="88" height="112" rx="8" fill="#fff" stroke="#60a5fa" stroke-width="1.5"/>
          <text x="180" y="64" text-anchor="middle" fill="#1d4ed8" font-size="11" font-weight="800">MỤC LỤC</text>
          <text x="180" y="86" text-anchor="middle" fill="#64748b" font-size="9.5">Section 2</text>
          <text x="180" y="128" text-anchor="middle" fill="#2563eb" font-size="12" font-weight="800">i, ii, iii</text>
          <rect x="242" y="34" width="88" height="112" rx="8" fill="#fff" stroke="#22c55e" stroke-width="2"/>
          <text x="286" y="64" text-anchor="middle" fill="#15803d" font-size="11" font-weight="800">NỘI DUNG</text>
          <text x="286" y="86" text-anchor="middle" fill="#64748b" font-size="9.5">Section 3</text>
          <text x="286" y="128" text-anchor="middle" fill="#16a34a" font-size="12" font-weight="800">1, 2, 3...</text>`;
      case 19: // Checklist 10 thông số A4
        return `
          <rect x="66" y="22" width="100" height="136" rx="6" fill="#fff" stroke="#10b981" stroke-width="2"/>
          <rect x="92" y="40" width="60" height="100" fill="#ecfdf5" stroke="#059669" stroke-dasharray="4 3"/>
          <text x="122" y="84" text-anchor="middle" fill="#065f46" font-size="13" font-weight="800">A4</text>
          <text x="122" y="102" text-anchor="middle" fill="#047857" font-size="9.5" font-weight="700">TNR 13pt</text>
          <text x="36" y="92" text-anchor="middle" fill="#047857" font-size="10" font-weight="800">3.5cm</text>
          <rect x="190" y="34" width="136" height="112" rx="10" fill="#fff" stroke="#a7f3d0"/>
          <text x="204" y="58" fill="#065f46" font-size="10.5" font-weight="700">✓ Lề Trái 3.5 · Phải 2.0</text>
          <text x="204" y="80" fill="#065f46" font-size="10.5" font-weight="700">✓ Trên / Dưới: 2.5 cm</text>
          <text x="204" y="102" fill="#065f46" font-size="10.5" font-weight="700">✓ Giãn dòng: 1.5 lines</text>
          <text x="204" y="124" fill="#065f46" font-size="10.5" font-weight="700">✓ Thụt dòng: 1.27 cm</text>`;
      case 20: // Danh mục Bảng & Hình tự động
        return `
          <rect x="34" y="32" width="136" height="116" rx="10" fill="#fff" stroke="#93c5fd" stroke-width="1.5"/>
          <text x="102" y="54" text-anchor="middle" fill="#1d4ed8" font-size="10.5" font-weight="800">Bảng 2.1. Tên bảng ↑</text>
          <rect x="52" y="64" width="100" height="58" rx="4" fill="#eff6ff" stroke="#3b82f6"/>
          <line x1="52" y1="84" x2="152" y2="84" stroke="#3b82f6"/><line x1="102" y1="64" x2="102" y2="122" stroke="#3b82f6"/>
          <rect x="190" y="32" width="136" height="116" rx="10" fill="#fff" stroke="#86efac" stroke-width="1.5"/>
          <rect x="212" y="48" width="92" height="58" rx="6" fill="#dcfce7" stroke="#22c55e"/>
          <polyline points="224,94 246,72 264,84 290,58" fill="none" stroke="#15803d" stroke-width="3"/>
          <text x="258" y="126" text-anchor="middle" fill="#15803d" font-size="10.5" font-weight="700" font-style="italic">Hình 2.1. Tên hình ↓</text>`;
      case 21: // Lỗi bảng bị cắt đôi & Repeat Header Row
        return `
          <rect x="44" y="24" width="272" height="58" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <rect x="56" y="34" width="248" height="18" rx="4" fill="#2563eb"/>
          <text x="180" y="47" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">TIÊU ĐỀ CỘT (LẶP TỰ ĐỘNG)</text>
          <rect x="56" y="56" width="248" height="16" rx="3" fill="#f1f5f9"/>
          <line x1="44" y1="90" x2="316" y2="90" stroke="#94a3b8" stroke-dasharray="5 4"/>
          <rect x="44" y="98" width="272" height="58" rx="8" fill="#fff" stroke="#22c55e" stroke-width="1.5"/>
          <rect x="56" y="108" width="248" height="18" rx="4" fill="#16a34a"/>
          <text x="180" y="121" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">✓ REPEAT HEADER ROW (TRANG SAU)</text>
          <rect x="56" y="130" width="248" height="16" rx="3" fill="#f0fdf4"/>`;
      case 22: // Ghép 5 file Word làm nhóm
        return `
          <rect x="30" y="28" width="54" height="24" rx="6" fill="#fff" stroke="#93c5fd"/><text x="57" y="44" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="700">File 1</text>
          <rect x="30" y="58" width="54" height="24" rx="6" fill="#fff" stroke="#93c5fd"/><text x="57" y="74" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="700">File 2</text>
          <rect x="30" y="88" width="54" height="24" rx="6" fill="#fff" stroke="#93c5fd"/><text x="57" y="104" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="700">File 3</text>
          <rect x="30" y="118" width="54" height="24" rx="6" fill="#fff" stroke="#93c5fd"/><text x="57" y="134" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="700">File 4-5</text>
          <text x="120" y="96" text-anchor="middle" fill="#2563eb" font-size="22" font-weight="800">⇒</text>
          <rect x="154" y="34" width="172" height="112" rx="12" fill="#fff" stroke="#2563eb" stroke-width="2"/>
          <text x="240" y="72" text-anchor="middle" fill="#1d4ed8" font-size="14" font-weight="800">1 FILE ĐỒNG BỘ</text>
          <text x="240" y="96" text-anchor="middle" fill="#16a34a" font-size="10.5" font-weight="700">✓ 1 Font · 1 Lề A4</text>
          <text x="240" y="116" text-anchor="middle" fill="#16a34a" font-size="10.5" font-weight="700">✓ Không dính chữ</text>`;
      case 23: // Khung viền bìa không lan sang trang 2
        return `
          <rect x="58" y="26" width="104" height="128" rx="6" fill="#fff" stroke="#cbd5e1"/>
          <rect x="68" y="36" width="84" height="108" fill="none" stroke="#1d4ed8" stroke-width="3.5"/>
          <rect x="73" y="41" width="74" height="98" fill="none" stroke="#1d4ed8" stroke-width="1"/>
          <text x="110" y="88" text-anchor="middle" fill="#1d4ed8" font-size="11" font-weight="800">TRANG BÌA</text>
          <text x="110" y="106" text-anchor="middle" fill="#16a34a" font-size="9.5" font-weight="700">✓ Có khung</text>
          <rect x="196" y="26" width="104" height="128" rx="6" fill="#fff" stroke="#cbd5e1"/>
          <rect x="212" y="48" width="72" height="8" rx="4" fill="#cbd5e1"/>
          <rect x="212" y="64" width="60" height="6" rx="3" fill="#e2e8f0"/>
          <rect x="212" y="78" width="68" height="6" rx="3" fill="#e2e8f0"/>
          <text x="248" y="122" text-anchor="middle" fill="#16a34a" font-size="9.5" font-weight="700">✓ Trang 2 sạch viền</text>`;
      case 24: // Dọn lỗi dấu cách & Enter bằng Ctrl+H
        return `
          <rect x="52" y="42" width="76" height="52" rx="10" fill="#fff" stroke="#3b82f6" stroke-width="2"/>
          <text x="90" y="74" text-anchor="middle" fill="#1d4ed8" font-size="17" font-weight="800">Ctrl</text>
          <text x="144" y="74" text-anchor="middle" fill="#64748b" font-size="18" font-weight="800">+</text>
          <rect x="160" y="42" width="54" height="52" rx="10" fill="#fff" stroke="#3b82f6" stroke-width="2"/>
          <text x="187" y="74" text-anchor="middle" fill="#1d4ed8" font-size="19" font-weight="800">H</text>
          <rect x="234" y="38" width="92" height="104" rx="10" fill="#fff" stroke="#cbd5e1"/>
          <text x="280" y="64" text-anchor="middle" fill="#dc2626" font-size="10.5" font-weight="700">^p^p → ^p</text>
          <text x="280" y="88" text-anchor="middle" fill="#dc2626" font-size="10.5" font-weight="700">" ," → ","</text>
          <text x="280" y="114" text-anchor="middle" fill="#16a34a" font-size="10.5" font-weight="800">✓ Sạch 30s</text>
          <text x="132" y="126" text-anchor="middle" fill="#334155" font-size="10.5" font-weight="700">Find &amp; Replace chuẩn</text>`;
      case 25: // Xuất Word sang PDF không lỗi font
        return `
          <rect x="44" y="44" width="90" height="92" rx="12" fill="#2563eb"/>
          <text x="89" y="96" text-anchor="middle" fill="#fff" font-size="18" font-weight="800">.DOCX</text>
          <text x="162" y="96" text-anchor="middle" fill="#64748b" font-size="22" font-weight="800">→</text>
          <rect x="190" y="44" width="126" height="92" rx="12" fill="#dc2626"/>
          <text x="253" y="84" text-anchor="middle" fill="#fff" font-size="20" font-weight="800">.PDF</text>
          <text x="253" y="108" text-anchor="middle" fill="#fef2f2" font-size="10.5" font-weight="700">✓ Nhúng font · Bookmark</text>
          <text x="253" y="124" text-anchor="middle" fill="#fee2e2" font-size="9.5">Ă Â Đ Ô Ơ Ư sắc nét</text>`;
      case 26: // In 2 mặt Mirror Margins đóng gáy
        return `
          <rect x="44" y="34" width="134" height="112" rx="6" fill="#fff" stroke="#10b981" stroke-width="1.5"/>
          <rect x="182" y="34" width="134" height="112" rx="6" fill="#fff" stroke="#10b981" stroke-width="1.5"/>
          <rect x="148" y="34" width="30" height="112" fill="#d1fae5"/>
          <rect x="182" y="34" width="30" height="112" fill="#d1fae5"/>
          <line x1="180" y1="26" x2="180" y2="154" stroke="#047857" stroke-width="3" stroke-dasharray="5 3"/>
          <text x="96" y="88" text-anchor="middle" fill="#065f46" font-size="11" font-weight="800">Trang chẵn</text>
          <text x="264" y="88" text-anchor="middle" fill="#065f46" font-size="11" font-weight="800">Trang lẻ</text>
          <text x="180" y="166" text-anchor="middle" fill="#047857" font-size="10" font-weight="800">Mirror Margins · Lề trong 3.5 cm</text>`;
      case 27: // Tỷ lệ vàng 3 chương 25 - 45 - 30
        return `
          <text x="180" y="48" text-anchor="middle" fill="#0369a1" font-size="12" font-weight="800">TỶ LỆ SỐ TRANG VÀNG (TIỂU LUẬN 3 CHƯƠNG)</text>
          <rect x="34" y="66" width="74" height="44" rx="8" fill="#38bdf8"/>
          <text x="71" y="92" text-anchor="middle" fill="#0c4a6e" font-size="11" font-weight="800">Ch.1 · 25%</text>
          <rect x="114" y="66" width="132" height="44" rx="8" fill="#10b981"/>
          <text x="180" y="92" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Ch.2 Thực trạng · 45%</text>
          <rect x="252" y="66" width="76" height="44" rx="8" fill="#f59e0b"/>
          <text x="290" y="92" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">Ch.3 · 30%</text>
          <text x="180" y="138" text-anchor="middle" fill="#475569" font-size="10.5" font-weight="600">Cân đối · Không "đầu voi đuôi chuột"</text>`;
      case 28: // Phần Mở đầu 6 tiểu mục ≤ 1 trang
        return `
          <rect x="44" y="28" width="272" height="124" rx="12" fill="#fff" stroke="#7dd3fc" stroke-width="1.5"/>
          <text x="180" y="50" text-anchor="middle" fill="#0369a1" font-size="11.5" font-weight="800">PHẦN MỞ ĐẦU GỌN ≤ 1 TRANG A4</text>
          <rect x="60" y="62" width="114" height="22" rx="6" fill="#e0f2fe"/><text x="117" y="77" text-anchor="middle" fill="#0c4a6e" font-size="9.5" font-weight="700">1. Lý do chọn đề tài</text>
          <rect x="184" y="62" width="116" height="22" rx="6" fill="#e0f2fe"/><text x="242" y="77" text-anchor="middle" fill="#0c4a6e" font-size="9.5" font-weight="700">2. Mục tiêu (TQ &amp; CT)</text>
          <rect x="60" y="92" width="114" height="22" rx="6" fill="#e0f2fe"/><text x="117" y="107" text-anchor="middle" fill="#0c4a6e" font-size="9.5" font-weight="700">3. Đối tượng &amp; Phạm vi</text>
          <rect x="184" y="92" width="116" height="22" rx="6" fill="#dcfce7"/><text x="242" y="107" text-anchor="middle" fill="#166534" font-size="9.5" font-weight="700">4–6. PP · Ý nghĩa · Kết cấu</text>
          <text x="180" y="138" text-anchor="middle" fill="#64748b" font-size="9.5">Chỉnh lại Mở đầu sau cùng để khớp 100%</text>`;
      case 29: // Công thức đặt tên đề tài 4 yếu tố
        return `
          <text x="180" y="46" text-anchor="middle" fill="#0369a1" font-size="11.5" font-weight="800">CÔNG THỨC TÊN ĐỀ TÀI SẮC BÉN (15–25 TỪ)</text>
          <rect x="30" y="64" width="74" height="46" rx="8" fill="#0284c7"/>
          <text x="67" y="91" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">Vấn đề</text>
          <rect x="110" y="64" width="76" height="46" rx="8" fill="#0d9488"/>
          <text x="148" y="91" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">Đối tượng</text>
          <rect x="192" y="64" width="74" height="46" rx="8" fill="#2563eb"/>
          <text x="229" y="91" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">Địa bàn</text>
          <rect x="272" y="64" width="58" height="46" rx="8" fill="#16a34a"/>
          <text x="301" y="91" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">Năm</text>
          <text x="180" y="136" text-anchor="middle" fill="#dc2626" font-size="10" font-weight="700">✕ Tránh từ mơ hồ "Tìm hiểu chung về..."</text>`;
      case 30: // Chương 1 không chép giáo trình
        return `
          <rect x="36" y="38" width="92" height="30" rx="6" fill="#fff" stroke="#7dd3fc"/><text x="82" y="57" text-anchor="middle" fill="#0369a1" font-size="10" font-weight="700">Tác giả A</text>
          <rect x="36" y="76" width="92" height="30" rx="6" fill="#fff" stroke="#7dd3fc"/><text x="82" y="95" text-anchor="middle" fill="#0369a1" font-size="10" font-weight="700">Tác giả B</text>
          <rect x="36" y="114" width="92" height="30" rx="6" fill="#fff" stroke="#7dd3fc"/><text x="82" y="133" text-anchor="middle" fill="#0369a1" font-size="10" font-weight="700">Tác giả C</text>
          <text x="152" y="98" text-anchor="middle" fill="#0284c7" font-size="22" font-weight="800">→</text>
          <rect x="176" y="42" width="148" height="98" rx="12" fill="#fff" stroke="#0284c7" stroke-width="2"/>
          <text x="250" y="74" text-anchor="middle" fill="#0369a1" font-size="12" font-weight="800">KHUNG TIÊU CHÍ</text>
          <text x="250" y="96" text-anchor="middle" fill="#334155" font-size="10">Đối chiếu &amp; chọn lọc</text>
          <text x="250" y="116" text-anchor="middle" fill="#16a34a" font-size="10" font-weight="700">Soi thẳng sang Ch.2</text>`;
      case 31: // Chương 2: Ưu điểm - Hạn chế - Nguyên nhân
        return `
          <rect x="30" y="38" width="94" height="106" rx="10" fill="#dcfce7" stroke="#22c55e" stroke-width="1.5"/>
          <text x="77" y="68" text-anchor="middle" fill="#15803d" font-size="22" font-weight="800">+</text>
          <text x="77" y="94" text-anchor="middle" fill="#166534" font-size="11" font-weight="800">ƯU ĐIỂM</text>
          <text x="77" y="114" text-anchor="middle" fill="#166534" font-size="9.5">Kèm số liệu</text>
          <rect x="133" y="38" width="94" height="106" rx="10" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
          <text x="180" y="68" text-anchor="middle" fill="#dc2626" font-size="22" font-weight="800">−</text>
          <text x="180" y="94" text-anchor="middle" fill="#991b1b" font-size="11" font-weight="800">HẠN CHẾ</text>
          <text x="180" y="114" text-anchor="middle" fill="#991b1b" font-size="9.5">Điểm nghẽn</text>
          <rect x="236" y="38" width="94" height="106" rx="10" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.5"/>
          <text x="283" y="68" text-anchor="middle" fill="#d97706" font-size="22" font-weight="800">?</text>
          <text x="283" y="94" text-anchor="middle" fill="#92400e" font-size="11" font-weight="800">NGUYÊN NHÂN</text>
          <text x="283" y="114" text-anchor="middle" fill="#92400e" font-size="9.5">Chủ &amp; Khách quan</text>`;
      case 32: // Chương 3 Giải pháp 1-1 + KPI
        return `
          <rect x="34" y="42" width="114" height="40" rx="8" fill="#fee2e2" stroke="#fca5a5"/><text x="91" y="66" text-anchor="middle" fill="#991b1b" font-size="10.5" font-weight="700">Hạn chế 2.3.1</text>
          <rect x="34" y="96" width="114" height="40" rx="8" fill="#fee2e2" stroke="#fca5a5"/><text x="91" y="120" text-anchor="middle" fill="#991b1b" font-size="10.5" font-weight="700">Hạn chế 2.3.2</text>
          <text x="172" y="68" text-anchor="middle" fill="#0284c7" font-size="18" font-weight="800">→</text>
          <text x="172" y="122" text-anchor="middle" fill="#0284c7" font-size="18" font-weight="800">→</text>
          <rect x="196" y="42" width="130" height="40" rx="8" fill="#dcfce7" stroke="#22c55e"/><text x="261" y="66" text-anchor="middle" fill="#166534" font-size="10.5" font-weight="800">Giải pháp 1 + KPI</text>
          <rect x="196" y="96" width="130" height="40" rx="8" fill="#dcfce7" stroke="#22c55e"/><text x="261" y="120" text-anchor="middle" fill="#166534" font-size="10.5" font-weight="800">Giải pháp 2 + Lộ trình</text>`;
      case 33: // Tiểu kết chương & Kết luận
        return `
          <rect x="36" y="34" width="138" height="112" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <text x="105" y="58" text-anchor="middle" fill="#0369a1" font-size="11" font-weight="800">TIỂU KẾT CHƯƠNG</text>
          <text x="105" y="82" text-anchor="middle" fill="#334155" font-size="10">Gọn 4–6 dòng</text>
          <text x="105" y="106" text-anchor="middle" fill="#dc2626" font-size="10" font-weight="700">✕ Không cảm ơn</text>
          <text x="105" y="124" text-anchor="middle" fill="#dc2626" font-size="10" font-weight="700">✕ Không xin lỗi</text>
          <rect x="188" y="34" width="138" height="112" rx="10" fill="#fff" stroke="#22c55e" stroke-width="1.5"/>
          <text x="257" y="58" text-anchor="middle" fill="#15803d" font-size="11" font-weight="800">KẾT LUẬN (≤1 TRANG)</text>
          <text x="257" y="84" text-anchor="middle" fill="#334155" font-size="10">✓ Đủ mạch Ch.1–2–3</text>
          <text x="257" y="104" text-anchor="middle" fill="#334155" font-size="10">✓ Khớp Mở đầu 100%</text>
          <text x="257" y="124" text-anchor="middle" fill="#334155" font-size="10">✓ Không thêm số mới</text>`;
      case 34: // Lời cảm ơn & Lời cam đoan
        return `
          <rect x="54" y="28" width="252" height="124" rx="12" fill="#fff" stroke="#93c5fd" stroke-width="1.5"/>
          <text x="180" y="54" text-anchor="middle" fill="#1d4ed8" font-size="12" font-weight="800">LỜI CẢM ƠN &amp; LỜI CAM ĐOAN</text>
          <rect x="82" y="68" width="196" height="7" rx="3" fill="#e2e8f0"/>
          <rect x="82" y="84" width="172" height="7" rx="3" fill="#e2e8f0"/>
          <rect x="82" y="100" width="144" height="7" rx="3" fill="#dcfce7"/>
          <text x="242" y="134" text-anchor="middle" fill="#0369a1" font-size="10.5" font-style="italic" font-weight="700">✍️ Đúng Học hàm · Học vị GV</text>`;
      case 35: // Quy tắc Không 4 trang toàn chữ
        return `
          <rect x="44" y="30" width="124" height="120" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
          <rect x="58" y="46" width="96" height="7" rx="3" fill="#cbd5e1"/>
          <rect x="58" y="60" width="96" height="7" rx="3" fill="#e2e8f0"/>
          <rect x="58" y="76" width="96" height="44" rx="5" fill="#ccfbf1" stroke="#14b8a6"/>
          <rect x="70" y="98" width="14" height="16" fill="#0f766e"/><rect x="92" y="88" width="14" height="26" fill="#14b8a6"/><rect x="114" y="82" width="14" height="32" fill="#0d9488"/>
          <rect x="58" y="128" width="74" height="6" rx="3" fill="#e2e8f0"/>
          <rect x="186" y="42" width="136" height="96" rx="10" fill="#fff" stroke="#99f6e4"/>
          <text x="254" y="68" text-anchor="middle" fill="#0f766e" font-size="11.5" font-weight="800">KHÔNG 4 TRANG</text>
          <text x="254" y="86" text-anchor="middle" fill="#0f766e" font-size="11.5" font-weight="800">TOÀN CHỮ!</text>
          <text x="254" y="112" text-anchor="middle" fill="#475569" font-size="10">Tối thiểu 5–7 bảng/hình</text>`;
      case 36: // Ma trận IFE, EFE, SPACE & SWOT
        return `
          <rect x="46" y="28" width="128" height="58" rx="10" fill="#dcfce7" stroke="#22c55e" stroke-width="1.5"/>
          <text x="110" y="54" text-anchor="middle" fill="#15803d" font-size="13" font-weight="800">S · Điểm mạnh</text>
          <text x="110" y="72" text-anchor="middle" fill="#166534" font-size="9.5">Nội bộ (IFE)</text>
          <rect x="186" y="28" width="128" height="58" rx="10" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5"/>
          <text x="250" y="54" text-anchor="middle" fill="#b91c1c" font-size="13" font-weight="800">W · Điểm yếu</text>
          <text x="250" y="72" text-anchor="middle" fill="#991b1b" font-size="9.5">Nội bộ (IFE)</text>
          <rect x="46" y="96" width="128" height="58" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/>
          <text x="110" y="122" text-anchor="middle" fill="#0369a1" font-size="13" font-weight="800">O · Cơ hội</text>
          <text x="110" y="140" text-anchor="middle" fill="#0c4a6e" font-size="9.5">Bên ngoài (EFE)</text>
          <rect x="186" y="96" width="128" height="58" rx="10" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.5"/>
          <text x="250" y="122" text-anchor="middle" fill="#b45309" font-size="13" font-weight="800">T · Thách thức</text>
          <text x="250" y="140" text-anchor="middle" fill="#92400e" font-size="9.5">Bên ngoài (EFE)</text>`;
      case 37: // PESTEL & 5 áp lực Porter
        return `
          <rect x="34" y="34" width="44" height="44" rx="10" fill="#ef4444"/><text x="56" y="62" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">P</text>
          <rect x="86" y="34" width="44" height="44" rx="10" fill="#f59e0b"/><text x="108" y="62" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">E</text>
          <rect x="138" y="34" width="44" height="44" rx="10" fill="#10b981"/><text x="160" y="62" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">S</text>
          <rect x="190" y="34" width="44" height="44" rx="10" fill="#3b82f6"/><text x="212" y="62" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">T</text>
          <rect x="242" y="34" width="44" height="44" rx="10" fill="#14b8a6"/><text x="264" y="62" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">E</text>
          <rect x="294" y="34" width="44" height="44" rx="10" fill="#8b5cf6"/><text x="316" y="62" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">L</text>
          <rect x="52" y="96" width="256" height="46" rx="10" fill="#fff" stroke="#fde68a" stroke-width="1.5"/>
          <text x="180" y="118" text-anchor="middle" fill="#92400e" font-size="11.5" font-weight="800">+ 5 Áp Lực Cạnh Tranh Porter</text>
          <text x="180" y="134" text-anchor="middle" fill="#64748b" font-size="9.5">Chốt rõ Cơ hội (O) hay Đe dọa (T) cho doanh nghiệp</text>`;
      case 38: // Đọc Báo cáo tài chính 3 năm
        return `
          <rect x="38" y="30" width="284" height="120" rx="12" fill="#fff" stroke="#99f6e4" stroke-width="1.5"/>
          <text x="180" y="52" text-anchor="middle" fill="#0f766e" font-size="11.5" font-weight="800">BÁO CÁO TÀI CHÍNH HỢP NHẤT KIỂM TOÁN</text>
          <rect x="64" y="98" width="38" height="34" rx="5" fill="#99f6e4"/><text x="83" y="144" text-anchor="middle" fill="#475569" font-size="9.5" font-weight="700">2023</text>
          <rect x="116" y="82" width="38" height="50" rx="5" fill="#2dd4bf"/><text x="135" y="144" text-anchor="middle" fill="#475569" font-size="9.5" font-weight="700">2024</text>
          <rect x="168" y="64" width="38" height="68" rx="5" fill="#0f766e"/><text x="187" y="144" text-anchor="middle" fill="#0f766e" font-size="9.5" font-weight="800">2025</text>
          <text x="262" y="84" text-anchor="middle" fill="#0f766e" font-size="12" font-weight="800">ROA · ROE</text>
          <text x="262" y="106" text-anchor="middle" fill="#16a34a" font-size="11" font-weight="700">Biên LN gộp</text>
          <text x="262" y="126" text-anchor="middle" fill="#64748b" font-size="9.5">Cùng 1 đơn vị tính</text>`;
      case 39: // Bảng hỏi Likert 5 mức
        return `
          <rect x="44" y="30" width="272" height="120" rx="12" fill="#fff" stroke="#99f6e4" stroke-width="1.5"/>
          <text x="180" y="54" text-anchor="middle" fill="#0f766e" font-size="11.5" font-weight="800">THANG ĐO LIKERT 5 MỨC (KHẢO SÁT)</text>
          <circle cx="84" cy="92" r="16" fill="#f1f5f9" stroke="#cbd5e1"/><text x="84" y="97" text-anchor="middle" fill="#475569" font-size="12" font-weight="700">1</text>
          <circle cx="132" cy="92" r="16" fill="#f1f5f9" stroke="#cbd5e1"/><text x="132" y="97" text-anchor="middle" fill="#475569" font-size="12" font-weight="700">2</text>
          <circle cx="180" cy="92" r="16" fill="#f1f5f9" stroke="#cbd5e1"/><text x="180" y="97" text-anchor="middle" fill="#475569" font-size="12" font-weight="700">3</text>
          <circle cx="228" cy="92" r="16" fill="#0d9488"/><text x="228" y="97" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">4</text>
          <circle cx="276" cy="92" r="16" fill="#f1f5f9" stroke="#cbd5e1"/><text x="276" y="97" text-anchor="middle" fill="#475569" font-size="12" font-weight="700">5</text>
          <text x="180" y="132" text-anchor="middle" fill="#475569" font-size="10">3–5 biến quan sát / nhân tố · Tránh câu 2 trong 1</text>`;
      case 40: // Đọc Cronbach Alpha, EFA & SPSS
        return `
          <rect x="34" y="38" width="90" height="104" rx="10" fill="#fff" stroke="#14b8a6" stroke-width="1.5"/>
          <text x="79" y="64" text-anchor="middle" fill="#0f766e" font-size="10.5" font-weight="800">Cronbach's α</text>
          <text x="79" y="96" text-anchor="middle" fill="#16a34a" font-size="17" font-weight="800">≥ 0.7</text>
          <text x="79" y="122" text-anchor="middle" fill="#64748b" font-size="9">Item ≥ 0.3</text>
          <rect x="135" y="38" width="90" height="104" rx="10" fill="#fff" stroke="#0284c7" stroke-width="1.5"/>
          <text x="180" y="64" text-anchor="middle" fill="#0369a1" font-size="10.5" font-weight="800">EFA · KMO</text>
          <text x="180" y="96" text-anchor="middle" fill="#0284c7" font-size="17" font-weight="800">0.5–1.0</text>
          <text x="180" y="122" text-anchor="middle" fill="#64748b" font-size="9">Sig &lt; 0.05</text>
          <rect x="236" y="38" width="90" height="104" rx="10" fill="#fff" stroke="#7c3aed" stroke-width="1.5"/>
          <text x="281" y="64" text-anchor="middle" fill="#6d28d9" font-size="10.5" font-weight="800">Hồi quy</text>
          <text x="281" y="96" text-anchor="middle" fill="#6d28d9" font-size="17" font-weight="800">VIF &lt; 2</text>
          <text x="281" y="122" text-anchor="middle" fill="#64748b" font-size="9">Xếp hạng Beta</text>`;
      case 41: // Chọn đúng loại biểu đồ
        return `
          <rect x="34" y="38" width="66" height="102" rx="10" fill="#fff" stroke="#cbd5e1"/>
          <rect x="46" y="88" width="12" height="24" fill="#0d9488"/><rect x="62" y="72" width="12" height="40" fill="#14b8a6"/><rect x="78" y="60" width="12" height="52" fill="#0f766e"/>
          <text x="67" y="128" text-anchor="middle" fill="#0f766e" font-size="10" font-weight="700">Cột</text>
          <rect x="110" y="38" width="66" height="102" rx="10" fill="#fff" stroke="#cbd5e1"/>
          <polyline points="122,102 138,84 152,90 166,64" fill="none" stroke="#2563eb" stroke-width="3"/>
          <text x="143" y="128" text-anchor="middle" fill="#1d4ed8" font-size="10" font-weight="700">Đường</text>
          <rect x="186" y="38" width="66" height="102" rx="10" fill="#fff" stroke="#cbd5e1"/>
          <circle cx="219" cy="84" r="22" fill="#fde68a"/><path d="M219,84 L219,62 A22,22 0 0,1 241,84 Z" fill="#f59e0b"/>
          <text x="219" y="128" text-anchor="middle" fill="#b45309" font-size="10" font-weight="700">Tròn ≤5</text>
          <rect x="262" y="38" width="66" height="102" rx="10" fill="#fff" stroke="#cbd5e1"/>
          <rect x="274" y="86" width="10" height="24" fill="#93c5fd"/><rect x="290" y="74" width="10" height="36" fill="#60a5fa"/><polyline points="279,78 295,68 312,60" fill="none" stroke="#dc2626" stroke-width="2.5"/>
          <text x="295" y="128" text-anchor="middle" fill="#dc2626" font-size="10" font-weight="700">Combo</text>`;
      case 42: // Triết học, KTCT, Pháp luật đại cương 9+
        return `
          <rect x="44" y="32" width="272" height="116" rx="12" fill="#fff" stroke="#fde68a" stroke-width="1.5"/>
          <text x="180" y="56" text-anchor="middle" fill="#92400e" font-size="12" font-weight="800">MÔN ĐẠI CƯƠNG ĐẠT 9+ KHÔNG CHÉP SÁCH</text>
          <rect x="60" y="72" width="108" height="56" rx="8" fill="#fef3c7"/>
          <text x="114" y="96" text-anchor="middle" fill="#92400e" font-size="11" font-weight="800">40% Lý luận</text>
          <text x="114" y="114" text-anchor="middle" fill="#a16207" font-size="9.5">Sơ đồ hóa quy luật</text>
          <text x="180" y="105" text-anchor="middle" fill="#d97706" font-size="18" font-weight="800">+</text>
          <rect x="192" y="72" width="108" height="56" rx="8" fill="#dcfce7" stroke="#22c55e"/>
          <text x="246" y="96" text-anchor="middle" fill="#15803d" font-size="11" font-weight="800">60% Thực tiễn</text>
          <text x="246" y="114" text-anchor="middle" fill="#166534" font-size="9.5">Liên hệ VN &amp; SV</text>`;
      case 43: // Chia việc nhóm 5 người không gánh team
        return `
          <circle cx="80" cy="64" r="16" fill="#7c3aed"/><text x="80" y="69" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">1</text>
          <circle cx="130" cy="64" r="16" fill="#2563eb"/><text x="130" y="69" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">2</text>
          <circle cx="180" cy="64" r="16" fill="#0d9488"/><text x="180" y="69" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">3</text>
          <circle cx="230" cy="64" r="16" fill="#f59e0b"/><text x="230" y="69" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">4</text>
          <circle cx="280" cy="64" r="16" fill="#16a34a"/><text x="280" y="69" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">5</text>
          <rect x="52" y="98" width="256" height="44" rx="10" fill="#fff" stroke="#d8b4fe" stroke-width="1.5"/>
          <text x="180" y="118" text-anchor="middle" fill="#6b21a8" font-size="11.5" font-weight="800">QUY TẮC 3 – 2 – 1 (NỘP NHÁP SỚM 72H)</text>
          <text x="180" y="134" text-anchor="middle" fill="#64748b" font-size="9.5">Chia rõ tiểu mục · Bảng đóng góp % minh bạch</text>`;
      case 44: // Slide PowerPoint bảo vệ 6x6
        return `
          <rect x="48" y="28" width="264" height="124" rx="10" fill="#fff" stroke="#a855f7" stroke-width="2"/>
          <rect x="48" y="28" width="264" height="28" rx="8" fill="#7e22ce"/>
          <text x="180" y="47" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">SLIDE BẢO VỆ 10 PHÚT · QUY TẮC 6×6</text>
          <circle cx="72" cy="76" r="4" fill="#7e22ce"/><rect x="84" y="72" width="96" height="8" rx="4" fill="#e9d5ff"/>
          <circle cx="72" cy="96" r="4" fill="#7e22ce"/><rect x="84" y="92" width="84" height="8" rx="4" fill="#e9d5ff"/>
          <circle cx="72" cy="116" r="4" fill="#7e22ce"/><rect x="84" y="112" width="92" height="8" rx="4" fill="#e9d5ff"/>
          <rect x="200" y="70" width="92" height="62" rx="8" fill="#f3e8ff" stroke="#c084fc"/>
          <text x="246" y="100" text-anchor="middle" fill="#6b21a8" font-size="16" font-weight="800">↑ 24%</text>
          <text x="246" y="118" text-anchor="middle" fill="#7e22ce" font-size="9.5">12–15 Slide gọn</text>`;
      case 45: // 10 câu hỏi phản biện Q&A
        return `
          <rect x="38" y="34" width="142" height="46" rx="12" fill="#f3e8ff" stroke="#a855f7"/>
          <text x="109" y="55" text-anchor="middle" fill="#6b21a8" font-size="11" font-weight="800">Q: Giảng viên hỏi xoáy?</text>
          <text x="109" y="71" text-anchor="middle" fill="#7e22ce" font-size="9.5">10 câu hỏi tủ hay gặp nhất</text>
          <rect x="164" y="96" width="158" height="50" rx="12" fill="#dcfce7" stroke="#22c55e"/>
          <text x="243" y="118" text-anchor="middle" fill="#166534" font-size="11" font-weight="800">A: Cảm ơn → Trọng tâm</text>
          <text x="243" y="135" text-anchor="middle" fill="#15803d" font-size="9.5">+ Dẫn chứng Bảng/Trang</text>`;
      case 46: // Checklist 15 phút cuối trước khi nộp LMS
        return `
          <circle cx="96" cy="90" r="42" fill="#fff" stroke="#10b981" stroke-width="4"/>
          <text x="96" y="88" text-anchor="middle" fill="#047857" font-size="20" font-weight="800">15'</text>
          <text x="96" y="106" text-anchor="middle" fill="#64748b" font-size="9.5" font-weight="700">TRƯỚC NỘP</text>
          <rect x="158" y="36" width="166" height="108" rx="10" fill="#fff" stroke="#a7f3d0" stroke-width="1.5"/>
          <text x="172" y="60" fill="#065f46" font-size="10.5" font-weight="700">✓ Đúng MSSV &amp; Tên GV</text>
          <text x="172" y="82" fill="#065f46" font-size="10.5" font-weight="700">✓ Bấm F9 cập nhật TOC</text>
          <text x="172" y="104" fill="#065f46" font-size="10.5" font-weight="700">✓ Xóa hết trang trắng</text>
          <text x="172" y="126" fill="#065f46" font-size="10.5" font-weight="700">✓ Nộp sớm trước 30 phút</text>`;
      case 47: // Báo cáo thực tập khi công ty không cho số liệu
        return `
          <rect x="38" y="42" width="124" height="96" rx="10" fill="#fff" stroke="#fca5a5" stroke-width="1.5"/>
          <text x="100" y="76" text-anchor="middle" fill="#b91c1c" font-size="22">🔒</text>
          <text x="100" y="100" text-anchor="middle" fill="#991b1b" font-size="10.5" font-weight="800">Bảo mật NDA</text>
          <text x="100" y="118" text-anchor="middle" fill="#64748b" font-size="9.5">Không có BCTC nội bộ</text>
          <text x="180" y="96" text-anchor="middle" fill="#0284c7" font-size="20" font-weight="800">→</text>
          <rect x="198" y="42" width="124" height="96" rx="10" fill="#fff" stroke="#38bdf8" stroke-width="1.5"/>
          <text x="260" y="68" text-anchor="middle" fill="#0369a1" font-size="10.5" font-weight="800">✓ 4 LỐI MỞ HỢP LỆ</text>
          <text x="260" y="88" text-anchor="middle" fill="#334155" font-size="9.5">• Quy trình nghiệp vụ</text>
          <text x="260" y="106" text-anchor="middle" fill="#334155" font-size="9.5">• Khảo sát khách hàng</text>
          <text x="260" y="124" text-anchor="middle" fill="#334155" font-size="9.5">• Tỷ trọng % / Chỉ số</text>`;
      case 48: // Sát deadline 48 giờ
        return `
          <text x="180" y="48" text-anchor="middle" fill="#7e22ce" font-size="12.5" font-weight="800">⚡ LỘ TRÌNH NƯỚC RÚT 48 GIỜ</text>
          <rect x="28" y="66" width="68" height="58" rx="8" fill="#ede9fe" stroke="#a78bfa"/>
          <text x="62" y="90" text-anchor="middle" fill="#6d28d9" font-size="12" font-weight="800">6H</text>
          <text x="62" y="108" text-anchor="middle" fill="#475569" font-size="9.5">Dàn ý+Nguồn</text>
          <rect x="104" y="66" width="84" height="58" rx="8" fill="#dbeafe" stroke="#60a5fa"/>
          <text x="146" y="90" text-anchor="middle" fill="#1d4ed8" font-size="12" font-weight="800">26H</text>
          <text x="146" y="108" text-anchor="middle" fill="#475569" font-size="9.5">Viết Ch.2→3→1</text>
          <rect x="196" y="66" width="66" height="58" rx="8" fill="#fef3c7" stroke="#f59e0b"/>
          <text x="229" y="90" text-anchor="middle" fill="#b45309" font-size="12" font-weight="800">10H</text>
          <text x="229" y="108" text-anchor="middle" fill="#475569" font-size="9.5">Soát AI/Lỗi</text>
          <rect x="270" y="66" width="62" height="58" rx="8" fill="#dcfce7" stroke="#22c55e"/>
          <text x="301" y="90" text-anchor="middle" fill="#15803d" font-size="12" font-weight="800">6H</text>
          <text x="301" y="108" text-anchor="middle" fill="#166534" font-size="9.5">Word+Nộp</text>`;
      case 49: // Rubric chấm điểm giảng viên
        return `
          <rect x="40" y="28" width="280" height="124" rx="12" fill="#fff" stroke="#7dd3fc" stroke-width="1.5"/>
          <text x="180" y="50" text-anchor="middle" fill="#0369a1" font-size="11.5" font-weight="800">RUBRIC CHẤM ĐIỂM TIỂU LUẬN (10Đ)</text>
          <text x="58" y="74" fill="#334155" font-size="10" font-weight="700">Nội dung &amp; Số liệu</text>
          <rect x="170" y="64" width="132" height="12" rx="6" fill="#e2e8f0"/><rect x="170" y="64" width="116" height="12" rx="6" fill="#16a34a"/>
          <text x="58" y="98" fill="#334155" font-size="10" font-weight="700">Giải pháp &amp; Logic</text>
          <rect x="170" y="88" width="132" height="12" rx="6" fill="#e2e8f0"/><rect x="170" y="88" width="96" height="12" rx="6" fill="#2563eb"/>
          <text x="58" y="122" fill="#334155" font-size="10" font-weight="700">Format &amp; Trích dẫn</text>
          <rect x="170" y="112" width="132" height="12" rx="6" fill="#e2e8f0"/><rect x="170" y="112" width="84" height="12" rx="6" fill="#f59e0b"/>`;
      default: // 50: Lộ trình 7 ngày cho Tân Sinh Viên -> A+
        return `
          <text x="180" y="46" text-anchor="middle" fill="#0369a1" font-size="12" font-weight="800">LỘ TRÌNH 7 NGÀY ĐẾN TIỂU LUẬN ĐIỂM A+</text>
          <rect x="28" y="64" width="52" height="58" rx="8" fill="#e0f2fe"/><text x="54" y="88" text-anchor="middle" fill="#0369a1" font-size="10" font-weight="800">N1–2</text><text x="54" y="106" text-anchor="middle" fill="#475569" font-size="8.5">Đề+Nguồn</text>
          <rect x="88" y="64" width="58" height="58" rx="8" fill="#dbeafe"/><text x="117" y="88" text-anchor="middle" fill="#1d4ed8" font-size="10" font-weight="800">N3–4</text><text x="117" y="106" text-anchor="middle" fill="#475569" font-size="8.5">Viết Ch.2-3</text>
          <rect x="154" y="64" width="58" height="58" rx="8" fill="#ede9fe"/><text x="183" y="88" text-anchor="middle" fill="#6d28d9" font-size="10" font-weight="800">N5–6</text><text x="183" y="106" text-anchor="middle" fill="#475569" font-size="8.5">Ch.1+Soát</text>
          <rect x="220" y="64" width="52" height="58" rx="8" fill="#fef3c7"/><text x="246" y="88" text-anchor="middle" fill="#b45309" font-size="10" font-weight="800">N7</text><text x="246" y="106" text-anchor="middle" fill="#475569" font-size="8.5">Word A4</text>
          <rect x="280" y="64" width="52" height="58" rx="8" fill="#16a34a"/><text x="306" y="98" text-anchor="middle" fill="#fff" font-size="16" font-weight="900">A+</text>`;
    }
  }

  window.getGuideSvg = function getGuideSvg(visualType, id, tag, title) {
    const t = getTheme(Number(id) || 1);
    const num = String(id || 1).padStart(2, "0");
    const safeAlt = String(title || `Cẩm nang số ${num}`).replace(/"/g, "&quot;");
    return `
      <div class="guide-2d-wrap" style="background:${t.bg};border-bottom:1px solid ${t.border};">
        <svg viewBox="0 0 360 180" xmlns="http://www.w3.org/2000/svg" class="guide-svg-2d" role="img" aria-label="${safeAlt}">
          <rect width="360" height="180" fill="${t.bg}"/>
          ${drawScene(id)}
        </svg>
        <span class="guide-num-pill" style="background:${t.accent};">Số ${num}</span>
      </div>`;
  };

  let _cachedPromise = null;
  window.loadCamNangArticles = function loadCamNangArticles() {
    if (!_cachedPromise) {
      _cachedPromise = fetch("/static/guides_data.json?v=20261219e")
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
