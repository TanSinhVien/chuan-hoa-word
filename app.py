"""
FastAPI web app for automated Vietnamese academic Word (.docx) formatting.
Designed to run smoothly on Render Free Tier (512 MB RAM, in-memory TTL store).
"""

from __future__ import annotations

import html as html_lib
import io
import json
import os
import time
import urllib.parse
import urllib.request
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles

from docx_engine import analyze_docx, format_docx, scan_errors

BASE_DIR = Path(__file__).resolve().parent
SITE_URL = "https://tansinhvien.onrender.com"
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB limit for Render Free tier
TTL_SECONDS = 30 * 60             # Auto-evict files from RAM after 30 minutes
MAX_STORE_ITEMS = 40              # Hard cap on concurrent files in RAM

app = FastAPI(title="Chuẩn Hóa Tiểu Luận – Định Dạng Word Tự Động", version="1.2.0")
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")

_GUIDES_CACHE: list[dict[str, Any]] | None = None


def _load_guides() -> list[dict[str, Any]]:
    global _GUIDES_CACHE
    if _GUIDES_CACHE is None:
        gpath = BASE_DIR / "static" / "guides_data.json"
        if gpath.is_file():
            _GUIDES_CACHE = json.loads(gpath.read_text(encoding="utf-8"))
        else:
            _GUIDES_CACHE = []
    return _GUIDES_CACHE


@dataclass
class StoredDoc:
    filename: str
    raw_bytes: bytes
    formatted_bytes: bytes | None = None
    created_at: float = field(default_factory=time.time)


_STORE: dict[str, StoredDoc] = {}
_FEEDBACK_LOG: list[dict[str, Any]] = []


def _cleanup_store() -> None:
    now = time.time()
    expired = [k for k, v in _STORE.items() if now - v.created_at > TTL_SECONDS]
    for k in expired:
        _STORE.pop(k, None)

    while len(_STORE) >= MAX_STORE_ITEMS:
        oldest_key = min(_STORE.items(), key=lambda item: item[1].created_at)[0]
        _STORE.pop(oldest_key, None)


def _get_doc(file_id: str) -> StoredDoc:
    _cleanup_store()
    entry = _STORE.get(file_id)
    if entry is None:
        raise HTTPException(
            status_code=404,
            detail="Phiên làm việc đã hết hạn hoặc file không tồn tại. Vui lòng tải file lên lại.",
        )
    return entry


@app.get("/health")
async def health():
    _cleanup_store()
    return {"status": "ok", "active_files": len(_STORE)}


@app.get("/", response_class=HTMLResponse)
async def index():
    html_path = BASE_DIR / "templates" / "index.html"
    return HTMLResponse(
        content=html_path.read_text(encoding="utf-8"),
        headers={"Cache-Control": "no-cache, no-store, must-revalidate"},
    )


@app.post("/upload")
async def upload(file: UploadFile = File(...)):
    _cleanup_store()
    filename = file.filename or "document.docx"
    if not filename.lower().endswith(".docx"):
        raise HTTPException(status_code=400, detail="Chỉ hỗ trợ định dạng file Word (.docx).")

    raw = await file.read()
    if len(raw) == 0:
        raise HTTPException(status_code=400, detail="File rỗng, không có nội dung.")
    if len(raw) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File quá 10MB",
        )
    # Basic ZIP/DOCX signature check (PK..)
    if not raw.startswith(b"PK"):
        raise HTTPException(
            status_code=400,
            detail="File không phải định dạng .docx hợp lệ (không hỗ trợ .doc cũ).",
        )

    file_id = str(uuid.uuid4())
    _STORE[file_id] = StoredDoc(filename=filename, raw_bytes=raw)
    return {"file_id": file_id, "filename": filename, "size": len(raw)}


@app.get("/analyze/{file_id}")
async def analyze(file_id: str):
    entry = _get_doc(file_id)
    try:
        result = analyze_docx(entry.raw_bytes)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Không thể đọc file Word: {exc}") from exc
    return result


@app.post("/scan/{file_id}")
async def scan(file_id: str):
    entry = _get_doc(file_id)
    try:
        return scan_errors(entry.raw_bytes)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Lỗi khi quét văn bản: {exc}") from exc


@app.post("/apply")
async def apply_formatting(request: Request):
    payload: dict[str, Any] = await request.json()
    file_id = str(payload.get("file_id", "")).strip()
    entry = _get_doc(file_id)

    try:
        formatted_bytes, stats = format_docx(entry.raw_bytes, payload)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Lỗi khi chuẩn hóa file: {exc}") from exc

    entry.formatted_bytes = formatted_bytes
    entry.created_at = time.time()
    return JSONResponse({
        "status": "ok",
        "download_url": f"/download/{file_id}",
        "stats": stats,
    })


@app.get("/download/{file_id}")
async def download(file_id: str):
    entry = _get_doc(file_id)
    if entry.formatted_bytes is None:
        raise HTTPException(status_code=400, detail="File chưa được xử lý. Vui lòng bấm Áp dụng trước.")

    stem = Path(entry.filename).stem
    out_name = f"{stem}_chuan_hoa.docx"
    quoted = urllib.parse.quote(out_name)

    return StreamingResponse(
        io.BytesIO(entry.formatted_bytes),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={
            "Content-Disposition": f"attachment; filename=\"document_chuan_hoa.docx\"; filename*=UTF-8''{quoted}"
        },
    )


def _post_to_gsheet(webhook_url: str, item: dict[str, Any]) -> None:
    req = urllib.request.Request(
        webhook_url,
        data=json.dumps(item, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        resp.read()


@app.post("/feedback")
async def submit_feedback(request: Request):
    data: dict[str, Any] = await request.json()
    message = str(data.get("message", "")).strip()
    if not message:
        raise HTTPException(status_code=400, detail="Vui lòng nhập nội dung góp ý.")
    # Vietnam time (UTC+7)
    vn_time = time.strftime("%d/%m/%Y %H:%M:%S", time.gmtime(time.time() + 7 * 3600))
    item = {
        "time": vn_time,
        "rating": int(data.get("rating", 5)),
        "name": str(data.get("name", "")).strip()[:80] or "Ẩn danh",
        "category": str(data.get("category", "Góp ý chung")).strip()[:60],
        "message": message[:2000],
    }
    _FEEDBACK_LOG.append(item)
    if len(_FEEDBACK_LOG) > 100:
        _FEEDBACK_LOG.pop(0)
    print(f"[FEEDBACK] {item['time']} | {item['rating']}* | {item['category']} | {item['name']}: {item['message']}", flush=True)

    webhook_url = os.environ.get("GSHEET_WEBHOOK_URL", "").strip()
    sheet_saved = False
    if webhook_url:
        try:
            _post_to_gsheet(webhook_url, item)
            sheet_saved = True
        except Exception as exc:
            print(f"[FEEDBACK_GSHEET_ERROR] {exc}", flush=True)

    return {"status": "ok", "sheet_saved": sheet_saved}


@app.post("/order")
async def submit_order(request: Request):
    data: dict[str, Any] = await request.json()
    contact = str(data.get("contact", "")).strip()
    if not contact:
        raise HTTPException(status_code=400, detail="Vui lòng nhập số Zalo hoặc SĐT để nhận báo giá.")
    vn_time = time.strftime("%d/%m/%Y %H:%M:%S", time.gmtime(time.time() + 7 * 3600))
    pkg = str(data.get("package", "Tư vấn chung")).strip()[:80]
    school = str(data.get("school", "")).strip()[:120]
    topic = str(data.get("topic", "")).strip()[:300]
    deadline = str(data.get("deadline", "")).strip()[:80]
    note = str(data.get("note", "")).strip()[:1000]
    summary = f"Gói: {pkg} | Trường/Ngành: {school or 'Chưa ghi'} | Đề tài: {topic or 'Cần gợi ý'} | Deadline: {deadline or 'Chưa ghi'} | Ghi chú: {note}"
    item = {
        "time": vn_time,
        "rating": 5,
        "name": f"{contact[:40]} ({school[:35]})" if school else contact[:80],
        "category": f"Đặt tư vấn: {pkg}",
        "message": summary[:2000],
    }
    print(f"[ORDER] {item['time']} | {item['name']} | {summary}", flush=True)

    webhook_url = os.environ.get("GSHEET_WEBHOOK_URL", "").strip()
    sheet_saved = False
    if webhook_url:
        try:
            _post_to_gsheet(webhook_url, item)
            sheet_saved = True
        except Exception as exc:
            print(f"[ORDER_GSHEET_ERROR] {exc}", flush=True)

    return {"status": "ok", "sheet_saved": sheet_saved, "summary": summary}


@app.get("/robots.txt", response_class=PlainTextResponse)
async def robots_txt():
    return f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n"


@app.get("/sitemap.xml")
async def sitemap_xml():
    guides = _load_guides()
    today = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 7 * 3600))
    urls = [
        f"  <url><loc>{SITE_URL}/</loc><lastmod>{today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>"
    ]
    for g in guides:
        slug = urllib.parse.quote(str(g.get("slug", "")))
        urls.append(
            f"  <url><loc>{SITE_URL}/cam-nang/{slug}</loc><lastmod>{today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>"
        )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    return Response(content=xml, media_type="application/xml; charset=utf-8")


@app.get("/cam-nang/{slug}", response_class=HTMLResponse)
async def guide_detail_ssr(slug: str):
    guides = _load_guides()
    by_id = {g["id"]: g for g in guides}
    guide = next((g for g in guides if g.get("slug") == slug), None)
    if guide is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài cẩm nang này.")

    idx = next(i for i, g in enumerate(guides) if g["id"] == guide["id"])
    prev_g = guides[idx - 1] if idx > 0 else None
    next_g = guides[idx + 1] if idx + 1 < len(guides) else None
    rel_guides = [by_id[rid] for rid in guide.get("related", []) if rid in by_id and rid != guide["id"]][:4]

    title_esc = html_lib.escape(guide["title"])
    desc_esc = html_lib.escape(guide["excerpt"])
    tag_esc = html_lib.escape(guide["tag"])
    canon = f"{SITE_URL}/cam-nang/{guide['slug']}"

    ld_article = json.dumps({
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": guide["title"],
        "description": guide["excerpt"],
        "inLanguage": "vi",
        "author": {"@type": "Organization", "name": "TânSinhViên"},
        "publisher": {
            "@type": "Organization",
            "name": "TânSinhViên",
            "logo": {"@type": "ImageObject", "url": f"{SITE_URL}/static/logo-tansinhvien.png"},
        },
        "mainEntityOfPage": canon,
    }, ensure_ascii=False)

    rel_html = "".join(
        f'<a class="rel-card" href="/cam-nang/{html_lib.escape(rg["slug"])}">'
        f'<span class="service-tag">{html_lib.escape(rg["tag"])}</span>'
        f'<strong>{html_lib.escape(rg["title"])}</strong>'
        f'<span class="muted">🕒 {rg.get("readMin", 5)} phút đọc →</span></a>'
        for rg in rel_guides
    )
    prev_next_html = (
        (f'<a class="btn btn-secondary btn-sm" href="/cam-nang/{html_lib.escape(prev_g["slug"])}">← Cẩm nang Số {prev_g["id"]}</a>' if prev_g else "<span></span>")
        + (f'<a class="btn btn-secondary btn-sm" href="/cam-nang/{html_lib.escape(next_g["slug"])}">Cẩm nang Số {next_g["id"]} →</a>' if next_g else "<span></span>")
    )

    page_html = f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title_esc} | TânSinhViên</title>
  <meta name="description" content="{desc_esc}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="{canon}" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="vi_VN" />
  <meta property="og:title" content="{title_esc}" />
  <meta property="og:description" content="{desc_esc}" />
  <meta property="og:url" content="{canon}" />
  <meta property="og:image" content="{SITE_URL}/static/logo-tansinhvien.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="icon" href="/static/logo-tansinhvien.png?v=1" type="image/png" />
  <link rel="stylesheet" href="/static/style.css?v=20261219d" />
  <script type="application/ld+json">{ld_article}</script>
</head>
<body>
  <div id="read-progress" class="read-progress"></div>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="/" class="brand" style="text-decoration:none;color:inherit;">
        <img src="/static/logo-tansinhvien.png?v=1" alt="TânSinhViên" class="brand-logo" />
        <span class="brand-sep">-</span>
        <span class="brand-tagline">Mục lục Tự Động Word</span>
      </a>
      <nav class="main-nav" aria-label="Điều hướng chính">
        <a class="nav-tab" href="/?tab=word">Word Tự Động</a>
        <a class="nav-tab" href="/?tab=service">Dịch vụ Tiểu Luận</a>
        <a class="nav-tab active" href="/?tab=guide">50 Cẩm Nang</a>
        <a class="nav-tab" href="/?tab=social">Kênh Truyền Thông</a>
      </nav>
    </div>
  </header>
  <main class="container main-content">
    <article class="guide-reader" style="margin:0 auto;">
      <div class="guide-breadcrumb"><a href="/?tab=guide">← Tất cả 50 Cẩm Nang Viết Luận</a> <span>/</span> <span>{tag_esc}</span></div>
      <div class="guide-reader-meta">
        <span class="service-tag">{tag_esc}</span>
        <span class="muted">🕒 {guide.get("readMin", 5)} phút đọc · Cập nhật {html_lib.escape(guide.get("date", ""))}</span>
      </div>
      <h1>{title_esc}</h1>
      <div id="ssr-guide-visual" class="guide-visual-hero" data-visual="{html_lib.escape(guide.get('visual', 'compare_box'))}" data-id="{guide['id']}" data-tag="{tag_esc}" data-title="{title_esc}"></div>
      <div class="guide-reader-body">{guide["content"]}</div>
      <div class="guide-prev-next">{prev_next_html}</div>
      <div class="guide-related-box">
        <h3>📚 Đọc tiếp các Cẩm nang liên quan</h3>
        <div class="rel-grid">{rel_html}</div>
      </div>
      <div class="guide-reader-cta">
        <p><strong>Muốn định dạng Word chuẩn A4, chèn bìa 49 trường &amp; mục lục tự động trong 10 giây?</strong></p>
        <div class="done-actions">
          <a href="/?tab=word" class="btn btn-primary">Dùng Word Tự Động miễn phí</a>
          <a href="/?tab=service" class="btn btn-secondary">Xem Bảng Giá Hỗ Trợ 1-1</a>
          <a href="https://zalo.me/0934335181" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Nhắn Zalo 0934.335.181</a>
        </div>
      </div>
    </article>
  </main>
  <script src="/static/guides.js?v=20261219d"></script>
  <script>
    (function(){{
      var el = document.getElementById("ssr-guide-visual");
      if (el && window.getGuideSvg) el.innerHTML = window.getGuideSvg(el.dataset.visual, el.dataset.id, el.dataset.tag, el.dataset.title);
      var bar = document.getElementById("read-progress");
      window.addEventListener("scroll", function(){{
        if (!bar) return;
        var h = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = h > 0 ? Math.min(100, Math.round((window.scrollY / h) * 100)) + "%" : "0%";
      }}, {{ passive: true }});
    }})();
  </script>
</body>
</html>"""
    return HTMLResponse(content=page_html)
