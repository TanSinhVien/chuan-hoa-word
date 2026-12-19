"""
FastAPI web app for automated Vietnamese academic Word (.docx) formatting.
Designed to run smoothly on Render Free Tier (512 MB RAM, in-memory TTL store).
"""

from __future__ import annotations

import base64
import html as html_lib
import io
import json
import os
import re
import time
import urllib.parse
import urllib.request
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from docx import Document as DocxDocument
from docx.oxml.ns import qn
from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image as PILImage

from docx_engine import analyze_docx, format_docx, scan_errors

BASE_DIR = Path(__file__).resolve().parent
SITE_URL = "https://tansinhvien.onrender.com"
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB limit for Render Free tier
TTL_SECONDS = 30 * 60             # Auto-evict files from RAM after 30 minutes
MAX_STORE_ITEMS = 40              # Hard cap on concurrent files in RAM

app = FastAPI(title="Chuẩn Hóa Tiểu Luận – Định Dạng Word Tự Động", version="1.3.0")


@app.get("/static/samples/{filename:path}")
async def block_raw_sample_download(filename: str):
    """Protect VIP sample .docx files from direct downloading; serve read-only preview instead."""
    raise HTTPException(status_code=403, detail="Bài mẫu VIP chỉ hỗ trợ chế độ đọc trực tuyến trên TânSinhViên.")


app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")

_GUIDES_CACHE: list[dict[str, Any]] | None = None
_SAMPLES_CACHE: list[dict[str, Any]] | None = None
_SAMPLE_HTML_CACHE: dict[str, dict[str, Any]] = {}


def _load_samples() -> list[dict[str, Any]]:
    global _SAMPLES_CACHE
    if _SAMPLES_CACHE is None:
        spath = BASE_DIR / "static" / "samples_data.json"
        if spath.is_file():
            _SAMPLES_CACHE = json.loads(spath.read_text(encoding="utf-8"))
        else:
            _SAMPLES_CACHE = []
    return _SAMPLES_CACHE


def _render_docx_readonly_html(docx_path: Path) -> str:
    """Convert a .docx sample essay into clean read-only HTML (text, updated TOC, auto TOF fallback, colored tables, embedded charts)."""
    doc = DocxDocument(str(docx_path))
    rels = doc.part.rels
    out: list[str] = []

    _ERR_LIST_RE = re.compile(
        r"no\s+table\s+of\s+(figures|contents)\s+entries\s+found",
        re.IGNORECASE,
    )
    _HELPER_NOTE_RE = re.compile(
        r"(nhấn|nhấp)\s+chuột\s+phải.*update\s+field|"
        r"chọn\s+[“\"']?update\s+field|"
        r"bấm\s+update\s+field.*word|"
        r"update\s+entire\s+table",
        re.IGNORECASE,
    )
    _TBL_CAP_RE = re.compile(r"^Bảng\s+\d+(?:\.\d+)?[\.:]\s+\S", re.IGNORECASE)
    _FIG_CAP_RE = re.compile(r"^(?:Hình|Biểu\s*đồ|Sơ\s*đồ)\s+\d+(?:\.\d+)?[\.:]\s+\S", re.IGNORECASE)
    _PAGE_NUM_RE = re.compile(r"^(?:\d{1,3}|[ivxlcdm]{1,6})$", re.IGNORECASE)

    def _p_plain_text(p_el) -> str:
        in_instr = False
        buf: list[str] = []
        for node in p_el.iter():
            tag = node.tag
            if tag == qn("w:fldChar"):
                ftype = node.get(qn("w:fldCharType"), "")
                if ftype == "begin":
                    in_instr = True
                elif ftype in ("separate", "end"):
                    in_instr = False
            elif tag == qn("w:instrText"):
                continue
            elif tag == qn("w:t") and not in_instr:
                if node.text:
                    buf.append(node.text)
            elif tag == qn("w:tab") and not in_instr and node.getparent() is not None and node.getparent().tag == qn("w:r"):
                buf.append("\t")
        return re.sub(r"[ \t]+", " ", "".join(buf)).strip()

    def _container_instr_text(el) -> str:
        return " ".join((n.text or "") for n in el.iter(qn("w:instrText")))

    # Pre-scan body captions & exact Word <w:lastRenderedPageBreak/> pagination
    raw_page = 1
    body_start_raw: int | None = None
    toc_first_page: int = 1
    raw_tbl_caps: list[tuple[str, int]] = []
    raw_fig_caps: list[tuple[str, int]] = []
    seen_tbl_caps: set[str] = set()
    seen_fig_caps: set[str] = set()

    for child in doc.element.body:
        ctag = child.tag
        if ctag == qn("w:sdt"):
            # Inspect main TOC first page number if available (e.g. PHẦN MỞ ĐẦU -> 1)
            for p_el in child.iter(qn("w:p")):
                raw_page += sum(1 for _ in p_el.iter(qn("w:lastRenderedPageBreak")))
                ptxt = _p_plain_text(p_el)
                if toc_first_page == 1 and re.search(r"mở\s+đầu", ptxt, re.IGNORECASE):
                    m_pg = re.search(r"(\d{1,3})\s*$", ptxt)
                    if m_pg:
                        toc_first_page = int(m_pg.group(1))
        elif ctag == qn("w:p"):
            raw_page += sum(1 for _ in child.iter(qn("w:lastRenderedPageBreak")))
            pPr = child.find(qn("w:pPr"))
            pStyle = pPr.find(qn("w:pStyle")) if pPr is not None else None
            sval = (pStyle.get(qn("w:val"), "") if pStyle is not None else "").lower()
            ptxt = _p_plain_text(child)
            if body_start_raw is None and sval.startswith("heading1") and re.search(r"mở\s+đầu|chương\s+1", ptxt, re.IGNORECASE):
                body_start_raw = raw_page
            has_tab = any(
                n.getparent() is not None and n.getparent().tag == qn("w:r")
                for n in child.iter(qn("w:tab"))
            )
            if not has_tab and 6 < len(ptxt) < 240:
                if _TBL_CAP_RE.match(ptxt):
                    key = ptxt.lower()
                    if key not in seen_tbl_caps:
                        seen_tbl_caps.add(key)
                        raw_tbl_caps.append((ptxt, raw_page))
                elif _FIG_CAP_RE.match(ptxt):
                    key = ptxt.lower()
                    if key not in seen_fig_caps:
                        seen_fig_caps.add(key)
                        raw_fig_caps.append((ptxt, raw_page))
        elif ctag == qn("w:tbl"):
            raw_page += sum(1 for _ in child.iter(qn("w:lastRenderedPageBreak")))

    page_offset = (body_start_raw - toc_first_page) if body_start_raw is not None else 0
    auto_tables = [(t, max(1, pg - page_offset)) for t, pg in raw_tbl_caps]
    auto_figures = [(t, max(1, pg - page_offset)) for t, pg in raw_fig_caps]

    def _render_auto_list_box(items: list[tuple[str, int]]) -> str:
        if not items:
            return ""
        rows = [
            f'<div class="rv-toc-row rv-toc-1">'
            f'<span class="rv-tab-left">{html_lib.escape(label)}</span>'
            f'<span class="rv-tab-dots"></span>'
            f'<span class="rv-tab-num">{pg}</span>'
            f'</div>'
            for label, pg in items
        ]
        return '<div class="rv-toc-box">' + "".join(rows) + "</div>"

    def render_p(p_el, in_table: bool = False) -> str:
        plain_chk = _p_plain_text(p_el)
        if not in_table and plain_chk:
            if _ERR_LIST_RE.search(plain_chk) or _HELPER_NOTE_RE.search(plain_chk):
                return ""

        pPr = p_el.find(qn("w:pPr"))
        style_val = ""
        jc_val = ""
        has_dot_or_right_tab = False
        if pPr is not None:
            pStyle = pPr.find(qn("w:pStyle"))
            if pStyle is not None:
                style_val = pStyle.get(qn("w:val"), "")
            jc = pPr.find(qn("w:jc"))
            if jc is not None:
                jc_val = jc.get(qn("w:val"), "")
            tabs_el = pPr.find(qn("w:tabs"))
            if tabs_el is not None:
                for t_el in tabs_el.findall(qn("w:tab")):
                    if t_el.get(qn("w:val"), "") == "right" or t_el.get(qn("w:leader"), "") == "dot":
                        has_dot_or_right_tab = True

        align_css = {"center": "center", "right": "right", "both": "justify", "left": "left"}.get(jc_val, "")
        segments: list[list[str]] = [[]]

        in_instr = False
        for node in p_el.iter():
            tag = node.tag
            if tag == qn("w:fldChar"):
                ftype = node.get(qn("w:fldCharType"), "")
                if ftype == "begin":
                    in_instr = True
                elif ftype in ("separate", "end"):
                    in_instr = False
            elif tag == qn("w:instrText"):
                continue
            elif tag == qn("w:t") and not in_instr:
                txt = node.text or ""
                if not txt:
                    continue
                parent_r = node.getparent()
                rPr = parent_r.find(qn("w:rPr")) if parent_r is not None else None
                bold = False
                italic = False
                if rPr is not None:
                    b_el = rPr.find(qn("w:b"))
                    i_el = rPr.find(qn("w:i"))
                    bold = b_el is not None and b_el.get(qn("w:val"), "true") not in ("0", "false")
                    italic = i_el is not None and i_el.get(qn("w:val"), "true") not in ("0", "false")
                frag = html_lib.escape(txt)
                if bold:
                    frag = f"<strong>{frag}</strong>"
                if italic:
                    frag = f"<em>{frag}</em>"
                segments[-1].append(frag)
            elif tag == qn("w:tab") and not in_instr and node.getparent() is not None and node.getparent().tag == qn("w:r"):
                segments.append([])
            elif tag == qn("a:blip"):
                rid = node.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed")
                if rid and rid in rels:
                    try:
                        img_part = rels[rid].target_part
                        raw_blob = img_part.blob
                        ct = getattr(img_part, "content_type", "image/png") or "image/png"
                        # Compress large embedded PNG charts to lightweight crisp JPEG for fast viewer loads
                        if len(raw_blob) > 45000:
                            with PILImage.open(io.BytesIO(raw_blob)) as im:
                                if im.mode in ("RGBA", "P", "LA"):
                                    bg = PILImage.new("RGB", im.size, (255, 255, 255))
                                    rgba = im.convert("RGBA")
                                    bg.paste(rgba, mask=rgba.split()[-1])
                                    im = bg
                                elif im.mode != "RGB":
                                    im = im.convert("RGB")
                                if im.width > 900:
                                    nh = max(1, int(im.height * (900 / im.width)))
                                    im = im.resize((900, nh), PILImage.LANCZOS)
                                buf = io.BytesIO()
                                im.save(buf, format="JPEG", quality=82, optimize=True)
                                raw_blob = buf.getvalue()
                                ct = "image/jpeg"
                        b64 = base64.b64encode(raw_blob).decode("ascii")
                        segments[-1].append(f'<img class="rv-img" src="data:{ct};base64,{b64}" alt="Minh họa bài mẫu" loading="lazy" />')
                    except Exception:
                        pass

        sl = style_val.lower()
        st_attr = f' style="text-align:{align_css}"' if align_css else ""

        if len(segments) > 1 and not in_table:
            left_parts = ["".join(s).strip() for s in segments[:-1]]
            left_html = " ".join(x for x in left_parts if x)
            right_html = "".join(segments[-1]).strip()
            right_plain = re.sub(r"<[^>]+>", "", right_html).strip()
            is_leader_line = (
                sl.startswith("toc")
                or has_dot_or_right_tab
                or bool(_PAGE_NUM_RE.match(right_plain))
            )
            if left_html and right_plain and is_leader_line and len(right_plain) <= 24:
                if sl.startswith("toc"):
                    lvl = sl[-1] if sl[-1] in ("1", "2", "3") else "1"
                    return (
                        f'<div class="rv-toc-row rv-toc-{lvl}">'
                        f'<span class="rv-tab-left">{left_html}</span>'
                        f'<span class="rv-tab-dots"></span>'
                        f'<span class="rv-tab-num">{right_html}</span>'
                        f'</div>'
                    )
                return (
                    f'<div class="rv-tab-row">'
                    f'<span class="rv-tab-left">{left_html}</span>'
                    f'<span class="rv-tab-dots"></span>'
                    f'<span class="rv-tab-num">{right_html}</span>'
                    f'</div>'
                )
            content = '<span class="rv-tab-space">&emsp;</span>'.join(
                "".join(s) for s in segments if "".join(s).strip()
            ).strip()
        else:
            content = "".join("".join(s) for s in segments).strip()

        if not content:
            return ""

        if sl.startswith("heading1"):
            return f'<h2 class="rv-h1"{st_attr}>{content}</h2>'
        if sl.startswith("heading2"):
            return f'<h3 class="rv-h2"{st_attr}>{content}</h3>'
        if sl.startswith("heading3"):
            return f'<h4 class="rv-h3"{st_attr}>{content}</h4>'
        if sl.startswith("toc"):
            lvl = sl[-1] if sl[-1] in ("1", "2", "3") else "1"
            return f'<div class="rv-toc-row rv-toc-{lvl}">{content}</div>'
        return f'<p class="rv-p"{st_attr}>{content}</p>'

    def render_tbl(tbl_el) -> str:
        rows_html: list[str] = []
        tr_list = tbl_el.findall(qn("w:tr"))
        for r_idx, tr in enumerate(tr_list):
            cells_html: list[str] = []
            for tc in tr.findall(qn("w:tc")):
                tcPr = tc.find(qn("w:tcPr"))
                bg_style = ""
                if tcPr is not None:
                    shd = tcPr.find(qn("w:shd"))
                    if shd is not None:
                        fill = shd.get(qn("w:fill"), "")
                        if fill and fill.lower() not in ("auto", "ffffff", "none"):
                            bg_style = f' style="background:#{html_lib.escape(fill)}"'
                cell_ps = [render_p(p, in_table=True) for p in tc.findall(qn("w:p"))]
                cell_body = "".join(x for x in cell_ps if x) or "&nbsp;"
                tag = "th" if r_idx == 0 else "td"
                cells_html.append(f"<{tag}{bg_style}>{cell_body}</{tag}>")
            if cells_html:
                rows_html.append(f"<tr>{''.join(cells_html)}</tr>")
        if not rows_html:
            return ""
        return f'<div class="rv-table-wrap"><table class="rv-table">{"".join(rows_html)}</table></div>'

    def _has_manual_list_after(siblings: list[Any], idx: int) -> bool:
        checked = 0
        for nxt in siblings[idx + 1 :]:
            if nxt.tag != qn("w:p"):
                break
            ntxt = _p_plain_text(nxt)
            if not ntxt:
                continue
            checked += 1
            if _TBL_CAP_RE.match(ntxt) or _FIG_CAP_RE.match(ntxt):
                return True
            if checked >= 2:
                break
        return False

    def walk_container(container) -> None:
        children = list(container)
        last_heading = ""
        for idx, child in enumerate(children):
            tag = child.tag
            if tag == qn("w:p"):
                ptxt = _p_plain_text(child)
                if ptxt and _ERR_LIST_RE.search(ptxt):
                    if not _has_manual_list_after(children, idx):
                        instr = (_container_instr_text(child) + " " + last_heading).lower()
                        if "bảng" in instr or "bang" in instr:
                            box_html = _render_auto_list_box(auto_tables)
                        elif any(k in instr for k in ("hình", "hinh", "biểu đồ", "bieu do", "sơ đồ", "so do")):
                            box_html = _render_auto_list_box(auto_figures)
                        else:
                            box_html = ""
                        if box_html:
                            out.append(box_html)
                    continue
                if ptxt and len(ptxt) < 120:
                    last_heading = ptxt
                h = render_p(child)
                if h:
                    out.append(h)
            elif tag == qn("w:tbl"):
                h = render_tbl(child)
                if h:
                    out.append(h)
            elif tag == qn("w:sdt"):
                sdt_content = child.find(qn("w:sdtContent"))
                if sdt_content is not None:
                    sdt_plain = " ".join(_p_plain_text(p) for p in sdt_content.iter(qn("w:p"))).strip()
                    if _ERR_LIST_RE.search(sdt_plain):
                        # Broken Word TOF field: skip if manual list already follows; otherwise auto-populate from real captions
                        if not _has_manual_list_after(children, idx):
                            instr = (_container_instr_text(sdt_content) + " " + last_heading).lower()
                            if "bảng" in instr or "bang" in instr:
                                box_html = _render_auto_list_box(auto_tables)
                            elif any(k in instr for k in ("hình", "hinh", "biểu đồ", "bieu do", "sơ đồ", "so do")):
                                box_html = _render_auto_list_box(auto_figures)
                            else:
                                box_html = ""
                            if box_html:
                                out.append(box_html)
                        continue
                    inner_start = len(out)
                    walk_container(sdt_content)
                    if len(out) > inner_start:
                        out.insert(inner_start, '<div class="rv-toc-box">')
                        out.append("</div>")

    walk_container(doc.element.body)
    return "\n".join(out)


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


@app.get("/api/sample-view/{sample_id}")
async def get_sample_readonly_view(sample_id: str):
    """Return read-only rendered HTML for a VIP sample essay (cached in RAM, max 12 entries)."""
    samples = _load_samples()
    item = next((s for s in samples if str(s.get("id", "")).upper() == sample_id.strip().upper()), None)
    if item is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài mẫu này.")

    sid = item["id"]
    if sid in _SAMPLE_HTML_CACHE:
        return JSONResponse(_SAMPLE_HTML_CACHE[sid], headers={"Cache-Control": "public, max-age=3600"})

    docx_path = BASE_DIR / "static" / "samples" / item["file"]
    if not docx_path.is_file():
        raise HTTPException(status_code=404, detail="Tệp bài mẫu chưa sẵn sàng.")

    try:
        rendered_html = _render_docx_readonly_html(docx_path)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Không thể hiển thị bài mẫu: {exc}") from exc

    payload = {
        "id": sid,
        "subject": item["subject"],
        "title": item["title"],
        "pages": item.get("pages", ""),
        "html": rendered_html,
    }
    if len(_SAMPLE_HTML_CACHE) >= 20:
        _SAMPLE_HTML_CACHE.pop(next(iter(_SAMPLE_HTML_CACHE)))
    _SAMPLE_HTML_CACHE[sid] = payload
    return JSONResponse(payload, headers={"Cache-Control": "public, max-age=3600"})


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
  <link rel="stylesheet" href="/static/style.css?v=20261219e" />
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
  <script src="/static/guides.js?v=20261219e"></script>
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
