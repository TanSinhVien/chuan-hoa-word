"""
FastAPI web app for automated Vietnamese academic Word (.docx) formatting.
Designed to run smoothly on Render Free Tier (512 MB RAM, in-memory TTL store).
"""

from __future__ import annotations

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
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from docx_engine import analyze_docx, format_docx, scan_errors

BASE_DIR = Path(__file__).resolve().parent
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB limit for Render Free tier
TTL_SECONDS = 30 * 60             # Auto-evict files from RAM after 30 minutes
MAX_STORE_ITEMS = 40              # Hard cap on concurrent files in RAM

app = FastAPI(title="Chuẩn Hóa Tiểu Luận – Định Dạng Word Tự Động", version="1.0.0")
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")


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
