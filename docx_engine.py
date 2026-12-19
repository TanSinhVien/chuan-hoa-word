"""
Core .docx analysis, formatting, and error-scanning engine.
Processes documents entirely in memory (io.BytesIO) for Render Free tier safety.
"""

from __future__ import annotations

import copy
import io
import re
from collections import Counter
from pathlib import Path
from typing import Any

from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Cm, Pt, RGBColor
from lxml import etree

try:
    from PIL import Image as PILImage
except ImportError:
    PILImage = None


# ---------------------------------------------------------------------------
# Regex patterns for Vietnamese academic documents
# ---------------------------------------------------------------------------

RE_CHAPTER = re.compile(
    r"^(CHƯƠNG|CHUONG|PHẦN|PHAN)\s+([0-9IVXLCDM]+)\b",
    re.IGNORECASE,
)

RE_FRONT_BACK_H1 = re.compile(
    r"^(PHẦN\s+MỞ\s+ĐẦU|LỜI\s+MỞ\s+ĐẦU|MỞ\s+ĐẦU|ĐẶT\s+VẤN\s+ĐỀ|LỜI\s+CẢM\s+ƠN|LỜI\s+CAM\s+ĐOAN|"
    r"TÓM\s+TẮT|ABSTRACT|KẾT\s+LUẬN(\s+VÀ\s+KIẾN\s+NGHỊ)?|KIẾN\s+NGHỊ|"
    r"(DANH\s+MỤC\s+)?TÀI\s+LIỆU\s+THAM\s+KHẢO|PHỤ\s+LỤC)\s*[:.\-–]?\s*$",
    re.IGNORECASE,
)

RE_H1_NUM = re.compile(r"^([IVXLCDM]+|\d+)\.\s+\S+")
RE_H2_NUM = re.compile(r"^\d+\.\d+\.?\s+\S+")
RE_H3_NUM = re.compile(r"^\d+\.\d+\.\d+\.?\s+\S+")

RE_CAPTION_TABLE = re.compile(r"^(Bảng|Bang)\s+\d+([.\-]\d+)*\s*[:.\-–]?", re.IGNORECASE)
RE_CAPTION_FIGURE = re.compile(r"^(Hình|Hinh|Sơ đồ|So do|Ảnh|Anh)\s+\d+([.\-]\d+)*\s*[:.\-–]?", re.IGNORECASE)
RE_CAPTION_CHART = re.compile(r"^(Biểu đồ|Bieu do|Đồ thị|Do thi)\s+\d+([.\-]\d+)*\s*[:.\-–]?", re.IGNORECASE)

RE_COVER_NOISE = re.compile(
    r"^(BỘ\s+(GIÁO\s+DỤC|TÀI\s+CHÍNH|CÔNG\s+THƯƠNG|Y\s+TẾ|QUỐC\s+PHÒNG|CÔNG\s+AN|LAO\s+ĐỘNG|KẾ\s+HOẠCH|NÔNG\s+NGHIỆP|XÂY\s+DỰNG|GIAO\s+THÔNG|TƯ\s+PHÁP|VĂN\s+HÓA|THÔNG\s+TIN|KHOA\s+HỌC)|"
    r"UBND\s+|ỦY\s+BAN\s+NHÂN\s+DÂN|ĐẠI\s+HỌC\s+QUỐC\s+GIA|TRƯỜNG\s+ĐẠI\s+HỌC|HỌC\s+VIỆN\s+|CAO\s+ĐẲNG\s+|"
    r"KHOA\s+|VIỆN\s+|BỘ\s+MÔN\s+|CHUYÊN\s+NGÀNH\s*[:]|NGÀNH\s*[:]|HỌC\s+PHẦN\s*[:]|MÔN\s+HỌC\s*[:]|"
    r"(BÀI\s+)?TIỂU\s+LUẬN|BÁO\s+CÁO\s+(THỰC\s+TẬP|KIẾN\s+TẬP|MÔN\s+HỌC|KẾT\s+THÚC|CHUYÊN\s+ĐỀ)|KHÓA\s+LUẬN|LUẬN\s+VĂN|ĐỀ\s+TÀI\s*[:]|"
    r"GIẢNG\s+VIÊN|GVHD|SINH\s+VIÊN|SVTH|HỌC\s+VIÊN|NHÓM\s+THỰC\s+HIỆN|MSSV|MSV|LỚP\s*[:]|MÃ\s+LỚP|"
    r"(TP\.?\s*HỒ\s+CHÍ\s+MINH|HÀ\s+NỘI|ĐÀ\s+NẴNG|CẦN\s+THƠ)\s*[,\-–]?\s*(NĂM|THÁNG|\d{4})?|"
    r"NĂM\s+HỌC\s+|HỌC\s+KỲ\s+|CỘNG\s+HÒA\s+XÃ\s+HỘI|ĐỘC\s+LẬP\s*[-–]\s*TỰ\s+DO)",
    re.IGNORECASE,
)

RE_NON_TOC_HEADING = re.compile(
    r"^(MỤC\s+LỤC|DANH\s+MỤC\s+(CÁC\s+)?(TỪ|CHỮ)\s+VIẾT\s+TẮT|"
    r"DANH\s+MỤC\s+(CÁC\s+)?(BẢNG(\s+BIỂU)?|HÌNH(\s+ẢNH)?|SƠ\s+ĐỒ(\s+VÀ\s+BIỂU\s+ĐỒ)?|BIỂU\s+ĐỒ))\s*[:.\-–]?\s*$",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Low-level XML helpers
# ---------------------------------------------------------------------------

def _hex_to_rgb(hex_color: str) -> RGBColor:
    clean = (hex_color or "#000000").strip().lstrip("#")
    if len(clean) != 6:
        clean = "000000"
    try:
        return RGBColor(int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16))
    except ValueError:
        return RGBColor(0, 0, 0)


def _set_run_font(run, font_name: str, font_size: float | None = None, color_hex: str | None = None,
                  bold: bool | None = None, italic: bool | None = None):
    run.font.name = font_name
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), font_name)
    rFonts.set(qn("w:hAnsi"), font_name)
    rFonts.set(qn("w:cs"), font_name)
    rFonts.set(qn("w:eastAsia"), font_name)

    if font_size is not None:
        run.font.size = Pt(float(font_size))
    if color_hex is not None:
        run.font.color.rgb = _hex_to_rgb(color_hex)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic


def _set_style_font(style, font_name: str, font_size: float, color_hex: str = "#000000",
                    bold: bool | None = None, italic: bool | None = None):
    style.font.name = font_name
    style.font.size = Pt(float(font_size))
    style.font.color.rgb = _hex_to_rgb(color_hex)
    if bold is not None:
        style.font.bold = bold
    if italic is not None:
        style.font.italic = italic

    rPr = style.element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), font_name)
    rFonts.set(qn("w:hAnsi"), font_name)
    rFonts.set(qn("w:cs"), font_name)
    rFonts.set(qn("w:eastAsia"), font_name)


def _ensure_paragraph_style(doc: Document, name: str, base_style: str = "Normal"):
    try:
        return doc.styles[name]
    except KeyError:
        st = doc.styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
        try:
            st.base_style = doc.styles[base_style]
        except KeyError:
            pass
        return st


def _has_image(paragraph) -> bool:
    xml = paragraph._p.xml
    return ("<w:drawing" in xml) or ("<w:pict" in xml) or ("<a:blip" in xml)


def _paragraph_is_bold(paragraph) -> bool:
    runs = [r for r in paragraph.runs if r.text.strip()]
    if not runs:
        return False
    bold_chars = sum(len(r.text.strip()) for r in runs if r.bold)
    total_chars = sum(len(r.text.strip()) for r in runs)
    return total_chars > 0 and (bold_chars / total_chars) >= 0.7


def _paragraph_font_size(paragraph) -> float | None:
    sizes = []
    for r in paragraph.runs:
        if r.text.strip() and r.font.size is not None:
            sizes.append(round(r.font.size.pt, 1))
    if sizes:
        return Counter(sizes).most_common(1)[0][0]
    if paragraph.style and paragraph.style.font and paragraph.style.font.size:
        return round(paragraph.style.font.size.pt, 1)
    return None


def _get_existing_heading_level(paragraph) -> int | None:
    if not paragraph.style or not paragraph.style.name:
        return None
    name = paragraph.style.name.lower()
    if name.startswith("heading 1") or name == "title":
        return 1
    if name.startswith("heading 2"):
        return 2
    if name.startswith("heading 3"):
        return 3
    return None


def _insert_paragraph_before(paragraph, text: str = "", style: str | None = None):
    new_p = paragraph.insert_paragraph_before(text)
    if style:
        try:
            new_p.style = style
        except KeyError:
            pass
    return new_p


def _set_style_outline_lvl(style, level_zero_based: int):
    """Ensure Word Navigation Pane & TOC recognize Heading 1/2/3 via w:outlineLvl."""
    pPr = style.element.get_or_add_pPr()
    outline = pPr.find(qn("w:outlineLvl"))
    if outline is None:
        outline = OxmlElement("w:outlineLvl")
        pPr.append(outline)
    outline.set(qn("w:val"), str(int(level_zero_based)))


def _clear_paragraph_outline(doc: Document, paragraph):
    """Reset non-heading paragraphs so stray Heading styles / outlineLvl never pollute Navigation Pane or TOC."""
    st_name = (paragraph.style.name if paragraph.style and paragraph.style.name else "").lower()
    if st_name.startswith(("heading", "title", "subtitle")):
        paragraph.style = doc.styles["Normal"]
    pPr = paragraph._p.find(qn("w:pPr"))
    if pPr is not None:
        outline = pPr.find(qn("w:outlineLvl"))
        if outline is not None:
            pPr.remove(outline)


def _remove_existing_tocs(doc: Document) -> int:
    """Remove old/broken Word TOC blocks (<w:sdt> TOC or TOC field/style paragraphs) before inserting a fresh TOC."""
    removed = 0
    body = doc.element.body
    # 1. Remove Structured Document Tag (<w:sdt>) TOC containers
    for sdt in list(body.findall(qn("w:sdt"))):
        xml = etree.tostring(sdt, encoding="unicode")
        if ("Table of Contents" in xml) or ("TOC " in xml) or ("docPartGallery" in xml and "Contents" in xml):
            body.remove(sdt)
            removed += 1

    # 2. Remove standalone TOC field / TOC 1-9 style paragraphs
    for p in list(doc.paragraphs):
        st_name = (p.style.name if p.style and p.style.name else "").lower()
        xml = p._p.xml
        is_toc_field = ("w:instrText" in xml and "TOC " in xml)
        is_toc_entry = st_name.startswith("toc ") or st_name == "toc heading"
        if is_toc_field or is_toc_entry:
            _remove_paragraph(p)
            removed += 1
    return removed


LOGOS_DIR = Path(__file__).resolve().parent / "static" / "logos"

SCHOOL_TEMPLATES: dict[str, dict[str, Any]] = {
    "neu": {
        "ministry": "",
        "name": "ĐẠI HỌC KINH TẾ QUỐC DÂN",
        "divider": "───────────────",
        "doc_type": "BÀI TIỂU LUẬN",
        "logo": "neu.png",
        "logo_first": False,
        "border_color": "0D3B7A",
    },
    "ueh": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "ĐẠI HỌC KINH TẾ TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "ueh.png",
        "logo_first": False,
        "border_color": "005F69",
    },
    "ftu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC NGOẠI THƯƠNG",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN MÔN HỌC",
        "logo": "ftu.png",
        "logo_first": False,
        "border_color": "9E1B22",
    },
    "ufm": {
        "ministry": "BỘ TÀI CHÍNH",
        "name": "TRƯỜNG ĐẠI HỌC TÀI CHÍNH – MARKETING",
        "divider": "───────────────",
        "doc_type": "BÀI TIỂU LUẬN",
        "logo": "ufm.png",
        "logo_first": False,
        "border_color": "004B91",
    },
    "hust": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "ĐẠI HỌC BÁCH KHOA HÀ NỘI",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "hust.png",
        "logo_first": False,
        "border_color": "B5121B",
    },
    "vnu": {
        "ministry": "ĐẠI HỌC QUỐC GIA HÀ NỘI",
        "name": "ĐẠI HỌC QUỐC GIA HÀ NỘI",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN CUỐI KỲ",
        "logo": "vnu.png",
        "logo_first": False,
        "border_color": "007A3D",
    },
    "vnuhcm": {
        "ministry": "ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH",
        "name": "ĐẠI HỌC QUỐC GIA TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN MÔN HỌC",
        "logo": "vnuhcm.png",
        "logo_first": False,
        "border_color": "004C97",
    },
    "tmu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC THƯƠNG MẠI",
        "divider": "───────────────",
        "doc_type": "BÀI THẢO LUẬN / TIỂU LUẬN",
        "logo": "tmu.png",
        "logo_first": False,
        "border_color": "1A237E",
    },
    "hvtc": {
        "ministry": "BỘ TÀI CHÍNH",
        "name": "HỌC VIỆN TÀI CHÍNH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN MÔN HỌC",
        "logo": "hvtc.png",
        "logo_first": False,
        "border_color": "0D5C63",
    },
    "fpt": {
        "ministry": "",
        "name": "TRƯỜNG ĐẠI HỌC FPT",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN / ASSIGNMENT",
        "logo": "fpt.png",
        "logo_first": True,
        "border_color": "F27024",
    },
    "hutech": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC CÔNG NGHỆ TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "hutech.png",
        "logo_first": False,
        "border_color": "0054A6",
    },
    "tdtu": {
        "ministry": "TỔNG LIÊN ĐOÀN LAO ĐỘNG VIỆT NAM",
        "name": "TRƯỜNG ĐẠI HỌC TÔN ĐỨC THẮNG",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN MÔN HỌC",
        "logo": "tdtu.png",
        "logo_first": False,
        "border_color": "C8102E",
    },
    # === KHỐI CÔNG LẬP — TP.HCM & MIỀN NAM (bổ sung) ===
    "hcmut": {
        "ministry": "ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH",
        "name": "TRƯỜNG ĐẠI HỌC BÁCH KHOA",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "hcmut.png",
        "logo_first": False,
        "border_color": "034EA2",
    },
    "hcmus": {
        "ministry": "ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH",
        "name": "TRƯỜNG ĐẠI HỌC KHOA HỌC TỰ NHIÊN",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "hcmus.png",
        "logo_first": False,
        "border_color": "004B87",
    },
    "uel": {
        "ministry": "ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH",
        "name": "TRƯỜNG ĐẠI HỌC KINH TẾ – LUẬT",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN CUỐI KỲ",
        "logo": "uel.png",
        "logo_first": False,
        "border_color": "0B4F8C",
    },
    "ussh": {
        "ministry": "ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH",
        "name": "TRƯỜNG ĐẠI HỌC KHOA HỌC XÃ HỘI VÀ NHÂN VĂN",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN HỌC PHẦN",
        "logo": "ussh.png",
        "logo_first": False,
        "border_color": "1A4B84",
    },
    "uit": {
        "ministry": "ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH",
        "name": "TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO ĐỒ ÁN / TIỂU LUẬN MÔN HỌC",
        "logo": "uit.png",
        "logo_first": False,
        "border_color": "00529B",
    },
    "iu": {
        "ministry": "ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH",
        "name": "TRƯỜNG ĐẠI HỌC QUỐC TẾ",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN / REPORT",
        "logo": "iu.png",
        "logo_first": False,
        "border_color": "1C3F94",
    },
    "hub": {
        "ministry": "NGÂN HÀNG NHÀ NƯỚC VIỆT NAM",
        "name": "TRƯỜNG ĐẠI HỌC NGÂN HÀNG TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "hub.png",
        "logo_first": False,
        "border_color": "003366",
    },
    "iuh": {
        "ministry": "BỘ CÔNG THƯƠNG",
        "name": "TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN MÔN HỌC",
        "logo": "iuh.png",
        "logo_first": False,
        "border_color": "1D3B8B",
    },
    "sgu": {
        "ministry": "ỦY BAN NHÂN DÂN THÀNH PHỐ HỒ CHÍ MINH",
        "name": "TRƯỜNG ĐẠI HỌC SÀI GÒN",
        "divider": "───────────────",
        "doc_type": "BÀI TIỂU LUẬN",
        "logo": "sgu.png",
        "logo_first": False,
        "border_color": "0054A6",
    },
    "ou": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC MỞ TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "ou.png",
        "logo_first": False,
        "border_color": "005AAA",
    },
    "hcmute": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "hcmute.png",
        "logo_first": False,
        "border_color": "004B91",
    },
    "hcmue": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC SƯ PHẠM TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "hcmue.png",
        "logo_first": False,
        "border_color": "114B8C",
    },
    "ulaw": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC LUẬT TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN MÔN HỌC",
        "logo": "ulaw.png",
        "logo_first": False,
        "border_color": "7F1D1D",
    },
    "ump": {
        "ministry": "BỘ Y TẾ",
        "name": "ĐẠI HỌC Y DƯỢC THÀNH PHỐ HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "CHUYÊN ĐỀ / TIỂU LUẬN",
        "logo": "ump.png",
        "logo_first": False,
        "border_color": "0B5394",
    },
    "nlu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC NÔNG LÂM TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "nlu.png",
        "logo_first": False,
        "border_color": "166534",
    },
    "uah": {
        "ministry": "BỘ XÂY DỰNG",
        "name": "TRƯỜNG ĐẠI HỌC KIẾN TRÚC TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "uah.png",
        "logo_first": False,
        "border_color": "7C2D12",
    },
    # === KHỐI CÔNG LẬP — MIỀN TRUNG & TÂY NAM BỘ ===
    "due": {
        "ministry": "ĐẠI HỌC ĐÀ NẴNG",
        "name": "TRƯỜNG ĐẠI HỌC KINH TẾ – ĐẠI HỌC ĐÀ NẴNG",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "due.png",
        "logo_first": False,
        "border_color": "005A8D",
    },
    "ctu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "ĐẠI HỌC CẦN THƠ",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "ctu.png",
        "logo_first": False,
        "border_color": "005596",
    },
    # === KHỐI CÔNG LẬP — HÀ NỘI & MIỀN BẮC (bổ sung) ===
    "uet": {
        "ministry": "ĐẠI HỌC QUỐC GIA HÀ NỘI",
        "name": "TRƯỜNG ĐẠI HỌC CÔNG NGHỆ",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "uet.png",
        "logo_first": False,
        "border_color": "005288",
    },
    "ulis": {
        "ministry": "ĐẠI HỌC QUỐC GIA HÀ NỘI",
        "name": "TRƯỜNG ĐẠI HỌC NGOẠI NGỮ",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "ulis.png",
        "logo_first": False,
        "border_color": "006633",
    },
    "ba": {
        "ministry": "NGÂN HÀNG NHÀ NƯỚC VIỆT NAM",
        "name": "HỌC VIỆN NGÂN HÀNG",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "ba.png",
        "logo_first": False,
        "border_color": "0B3D91",
    },
    "hanu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC HÀ NỘI",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN / ASSIGNMENT",
        "logo": "hanu.png",
        "logo_first": False,
        "border_color": "B91C1C",
    },
    "ptit": {
        "ministry": "BỘ THÔNG TIN VÀ TRUYỀN THÔNG",
        "name": "HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "ptit.png",
        "logo_first": False,
        "border_color": "C8102E",
    },
    "haui": {
        "ministry": "BỘ CÔNG THƯƠNG",
        "name": "TRƯỜNG ĐẠI HỌC CÔNG NGHIỆP HÀ NỘI",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "haui.png",
        "logo_first": False,
        "border_color": "004B8D",
    },
    "hmu": {
        "ministry": "BỘ Y TẾ",
        "name": "TRƯỜNG ĐẠI HỌC Y HÀ NỘI",
        "divider": "───────────────",
        "doc_type": "CHUYÊN ĐỀ / TIỂU LUẬN",
        "logo": "hmu.png",
        "logo_first": False,
        "border_color": "005A43",
    },
    "huce": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC XÂY DỰNG HÀ NỘI",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "huce.png",
        "logo_first": False,
        "border_color": "1D4ED8",
    },
    # === KHỐI TƯ THỤC & QUỐC TẾ (bổ sung) ===
    "hiu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC QUỐC TẾ HỒNG BÀNG",
        "divider": "───────────────",
        "doc_type": "BÀI TIỂU LUẬN CUỐI KỲ",
        "logo": "hiu.png",
        "logo_first": False,
        "border_color": "B71C1C",
    },
    "vlu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC VĂN LANG",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "vlu.png",
        "logo_first": False,
        "border_color": "C4161C",
    },
    "uef": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC KINH TẾ – TÀI CHÍNH TP. HỒ CHÍ MINH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "uef.png",
        "logo_first": False,
        "border_color": "C8102E",
    },
    "hsu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC HOA SEN",
        "divider": "───────────────",
        "doc_type": "BÀI TIỂU LUẬN",
        "logo": "hsu.png",
        "logo_first": False,
        "border_color": "00468B",
    },
    "nttu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC NGUYỄN TẤT THÀNH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "nttu.png",
        "logo_first": False,
        "border_color": "0B4EA2",
    },
    "rmit": {
        "ministry": "ĐẠI HỌC QUỐC TẾ RMIT (ÚC)",
        "name": "ĐẠI HỌC RMIT VIỆT NAM",
        "divider": "───────────────",
        "doc_type": "ESSAY / ASSIGNMENT COVER SHEET",
        "logo": "rmit.png",
        "logo_first": True,
        "border_color": "E60028",
    },
    "gdu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC GIA ĐỊNH",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "gdu.png",
        "logo_first": False,
        "border_color": "0B4F9C",
    },
    "vhu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC VĂN HIẾN",
        "divider": "───────────────",
        "doc_type": "BÀI TIỂU LUẬN CUỐI KỲ",
        "logo": "vhu.png",
        "logo_first": False,
        "border_color": "0054A6",
    },
    "dtu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "ĐẠI HỌC DUY TÂN",
        "divider": "───────────────",
        "doc_type": "BÁO CÁO TIỂU LUẬN",
        "logo": "dtu.png",
        "logo_first": False,
        "border_color": "B91C1C",
    },
    "tlu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC THĂNG LONG",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN KẾT THÚC HỌC PHẦN",
        "logo": "tlu.png",
        "logo_first": False,
        "border_color": "991B1B",
    },
    "dnu": {
        "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
        "name": "TRƯỜNG ĐẠI HỌC ĐẠI NAM",
        "divider": "───────────────",
        "doc_type": "TIỂU LUẬN MÔN HỌC",
        "logo": "dnu.png",
        "logo_first": False,
        "border_color": "EA580C",
    },
}


def _set_cover_table_borderless_fixed(table) -> None:
    """Hide all grid borders and lock fixed column widths for the cover layout table."""
    tblPr = table._tbl.tblPr
    for tag in ("w:tblBorders", "w:tblLayout", "w:tblCellMar"):
        old = tblPr.find(qn(tag))
        if old is not None:
            tblPr.remove(old)

    tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        '  <w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '  <w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '  <w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '  <w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '  <w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        '  <w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        "</w:tblBorders>"
    ))
    tblLayout = OxmlElement("w:tblLayout")
    tblLayout.set(qn("w:type"), "fixed")
    tblPr.append(tblLayout)
    tblPr.append(parse_xml(
        f'<w:tblCellMar {nsdecls("w")}>'
        '  <w:top w:w="0" w:type="dxa"/>'
        '  <w:left w:w="0" w:type="dxa"/>'
        '  <w:bottom w:w="0" w:type="dxa"/>'
        '  <w:right w:w="0" w:type="dxa"/>'
        "</w:tblCellMar>"
    ))


def _set_cover_row_exact_height(row, height_cm: float) -> None:
    trPr = row._tr.get_or_add_trPr()
    trHeight = OxmlElement("w:trHeight")
    trHeight.set(qn("w:val"), str(int(round(height_cm * 566.929))))
    trHeight.set(qn("w:hRule"), "exact")
    trPr.append(trHeight)
    trPr.append(OxmlElement("w:cantSplit"))


def _set_cover_cell_width(cell, width_cm: float) -> None:
    cell.width = Cm(width_cm)
    tcPr = cell._tc.get_or_add_tcPr()
    tcW = tcPr.find(qn("w:tcW"))
    if tcW is None:
        tcW = OxmlElement("w:tcW")
        tcPr.append(tcW)
    tcW.set(qn("w:w"), str(int(round(width_cm * 566.929))))
    tcW.set(qn("w:type"), "dxa")


def _insert_cover_page(doc: Document, cover: dict[str, Any], font_name: str, body_color: str = "#000000"):
    """
    Insert a fixed 6-zone A4 Vietnamese academic cover page (based on tao_bia_tieu_luan.py)
    inside its own Section 0 with classic double thickThinMediumGap page border.
    All 4 student/advisor info rows are always printed; blank inputs remain cleanly blank.
    """
    if not doc.paragraphs:
        doc.add_paragraph("")
    first_p = doc.paragraphs[0]

    school_key = str(cover.get("school_key", "")).strip().lower()
    tpl = SCHOOL_TEMPLATES.get(school_key)
    topic = str(cover.get("topic", "")).strip()
    faculty = str(cover.get("faculty", "")).strip()
    subject = str(cover.get("subject", "")).strip()
    advisor = str(cover.get("advisor", "")).strip()
    student_name = str(cover.get("student_name", "")).strip()
    student_id = str(cover.get("student_id", "")).strip()
    class_name = str(cover.get("class_name", "")).strip()
    city = str(cover.get("city", "")).strip()
    date_str = str(cover.get("date", "")).strip()

    cover_font = font_name or "Times New Roman"

    def add_cell_p(container, text: str, size_pt: float = 13, bold: bool = False,
                   italic: bool = False, underline: bool = False,
                   align: WD_ALIGN_PARAGRAPH = WD_ALIGN_PARAGRAPH.CENTER,
                   before: float = 0, after: float = 0, line_spacing: float = 1.15,
                   left_indent_cm: float = 0, use_first: bool = False):
        p = container.paragraphs[0] if use_first else container.add_paragraph()
        p.style = doc.styles["Normal"]
        _clear_paragraph_outline(doc, p)
        p.alignment = align
        p.paragraph_format.space_before = Pt(before)
        p.paragraph_format.space_after = Pt(after)
        p.paragraph_format.line_spacing = line_spacing
        p.paragraph_format.first_line_indent = Cm(0)
        if left_indent_cm:
            p.paragraph_format.left_indent = Cm(left_indent_cm)
        run = p.add_run(text)
        _set_run_font(run, cover_font, size_pt, body_color, bold=bold, italic=italic)
        if underline:
            run.underline = True
        return p

    # Build the 6-zone fixed-height borderless grid table, then move it before `first_p`
    grid = doc.add_table(rows=6, cols=1)
    grid.alignment = WD_TABLE_ALIGNMENT.CENTER
    grid.autofit = False
    _set_cover_table_borderless_fixed(grid)

    zone_heights = [4.0, 4.4, 2.0, 5.2, 5.8, 1.8]  # Total = 23.2 cm (never spills onto a blank page 2)
    content_w = 16.0
    for row, h_cm in zip(grid.rows, zone_heights):
        _set_cover_row_exact_height(row, h_cm)
        _set_cover_cell_width(row.cells[0], content_w)

    # Zone 1: Ministry -> University -> Faculty
    c_header = grid.cell(0, 0)
    c_header.vertical_alignment = WD_ALIGN_VERTICAL.TOP
    ministry = (tpl["ministry"] if tpl else "BỘ GIÁO DỤC VÀ ĐÀO TẠO") or "BỘ GIÁO DỤC VÀ ĐÀO TẠO"
    uni_name = tpl["name"] if tpl else (str(cover.get("school", "")).strip().upper() or "")
    doc_type = tpl["doc_type"] if tpl else "BÀI TIỂU LUẬN"

    if ministry != uni_name:
        add_cell_p(c_header, ministry.upper(), size_pt=13, bold=False, before=2, after=3, use_first=True)
        add_cell_p(c_header, uni_name.upper(), size_pt=13.5, bold=True, after=4)
    else:
        add_cell_p(c_header, uni_name.upper(), size_pt=13.5, bold=True, before=2, after=4, use_first=True)

    if faculty:
        add_cell_p(c_header, faculty.upper(), size_pt=13, bold=True, after=2)

    # Zone 2: University Logo (aspect-ratio fitted inside 5.5 x 3.8 cm)
    c_logo = grid.cell(1, 0)
    c_logo.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    p_logo = c_logo.paragraphs[0]
    p_logo.style = doc.styles["Normal"]
    _clear_paragraph_outline(doc, p_logo)
    p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_logo.paragraph_format.space_before = Pt(0)
    p_logo.paragraph_format.space_after = Pt(0)
    p_logo.paragraph_format.first_line_indent = Cm(0)

    logo_path = (LOGOS_DIR / tpl["logo"]) if tpl else None
    if logo_path and logo_path.is_file():
        max_w, max_h = 5.5, 3.8
        if PILImage is not None:
            with PILImage.open(logo_path) as im:
                w_px, h_px = im.size
            ratio = w_px / max(1, h_px)
            if max_w / max_h > ratio:
                final_h = max_h
                final_w = final_h * ratio
            else:
                final_w = max_w
                final_h = final_w / ratio
            p_logo.add_run().add_picture(str(logo_path), width=Cm(final_w), height=Cm(final_h))
        else:
            p_logo.add_run().add_picture(str(logo_path), height=Cm(3.4))

    # Zone 3: BÀI TIỂU LUẬN
    c_title = grid.cell(2, 0)
    c_title.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    add_cell_p(c_title, doc_type.upper(), size_pt=16, bold=True, use_first=True)
    if subject:
        add_cell_p(c_title, f"MÔN HỌC: {subject.upper()}", size_pt=13, bold=True, before=4)

    # Zone 4: Đề tài + Tên Đề Tài
    c_topic = grid.cell(3, 0)
    c_topic.vertical_alignment = WD_ALIGN_VERTICAL.TOP
    add_cell_p(
        c_topic, "Đề tài:", size_pt=13, bold=True, underline=True,
        align=WD_ALIGN_PARAGRAPH.LEFT, left_indent_cm=0.5, before=6, after=10, use_first=True,
    )
    if topic:
        add_cell_p(c_topic, topic.upper(), size_pt=14.5, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, line_spacing=1.3)

    # Zone 5: Fixed 4-row Info Block (always displays all 4 labels; blank if empty)
    c_info = grid.cell(4, 0)
    c_info.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    p_dummy = c_info.paragraphs[0]
    p_dummy.style = doc.styles["Normal"]
    p_dummy.paragraph_format.space_before = Pt(0)
    p_dummy.paragraph_format.space_after = Pt(0)
    p_dummy.paragraph_format.line_spacing = 1.0
    _set_run_font(p_dummy.add_run(""), cover_font, 1, body_color)

    info_rows = [
        ("GIẢNG VIÊN HƯỚNG DẪN:", advisor),
        ("SINH VIÊN THỰC HIỆN:", student_name),
        ("MÃ SỐ SINH VIÊN:", student_id),
        ("LỚP:", class_name),
    ]
    info_tbl = c_info.add_table(rows=len(info_rows), cols=3)
    info_tbl.alignment = WD_TABLE_ALIGNMENT.LEFT
    info_tbl.autofit = False
    _set_cover_table_borderless_fixed(info_tbl)

    col_widths = [1.4, 6.6, 8.0]  # Total = 16.0 cm (keeps "GIẢNG VIÊN HƯỚNG DẪN:" on 1 line)
    for idx, (label, val) in enumerate(info_rows):
        row = info_tbl.rows[idx]
        for ci, w_cm in enumerate(col_widths):
            _set_cover_cell_width(row.cells[ci], w_cm)
            row.cells[ci].vertical_alignment = WD_ALIGN_VERTICAL.TOP
        add_cell_p(row.cells[0], "", size_pt=13, use_first=True)
        add_cell_p(row.cells[1], label, size_pt=12.5, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, after=7, use_first=True)
        add_cell_p(row.cells[2], val, size_pt=13, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT, after=7, use_first=True)

    # Zone 6: City, Date pinned to bottom
    c_footer = grid.cell(5, 0)
    c_footer.vertical_alignment = WD_ALIGN_VERTICAL.BOTTOM
    footer_parts = [p for p in (city, date_str) if p]
    footer_text = ", ".join(footer_parts) if footer_parts else ""
    add_cell_p(c_footer, footer_text, size_pt=12.5, bold=True, after=2, use_first=True)

    # Move the cover grid table to the VERY START of <w:body> (index 0, BEFORE any <w:sdt> TOC!)
    body = doc.element.body
    body.remove(grid._tbl)
    body.insert(0, grid._tbl)

    # Create a tiny 1pt trailing paragraph right after the cover grid table (index 1 of <w:body>)
    # holding Section 0's sectPr + classic double cover border + nextPage break -> pushes TOC cleanly to Page 2!
    p_sec_end_el = parse_xml(
        f'<w:p {nsdecls("w")}>'
        '<w:pPr>'
        '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>'
        '<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>'
        '</w:pPr>'
        '</w:p>'
    )
    cover_sectPr = copy.deepcopy(doc.sections[-1]._sectPr)
    for tag in ("w:headerReference", "w:footerReference", "w:pgNumType", "w:pgBorders", "w:pgMar"):
        for node in cover_sectPr.findall(qn(tag)):
            cover_sectPr.remove(node)

    # Fixed A4 cover margins matching tao_bia_tieu_luan.py (top 2.0, bottom 2.0, left 3.0, right 2.0 cm)
    pg_mar = parse_xml(
        f'<w:pgMar {nsdecls("w")} w:top="1134" w:right="1134" w:bottom="1134" w:left="1701" '
        'w:header="708" w:footer="708" w:gutter="0"/>'
    )
    cover_sectPr.append(pg_mar)

    sect_type = cover_sectPr.find(qn("w:type"))
    if sect_type is None:
        sect_type = OxmlElement("w:type")
        cover_sectPr.append(sect_type)
    sect_type.set(qn("w:val"), "nextPage")

    # Classic thickThinMediumGap double border (matching tao_bia_tieu_luan.py)
    pg_borders = parse_xml(
        f'<w:pgBorders {nsdecls("w")} w:offsetFrom="text">'
        '<w:top w:val="thickThinMediumGap" w:sz="24" w:space="24" w:color="000000"/>'
        '<w:left w:val="thickThinMediumGap" w:sz="24" w:space="24" w:color="000000"/>'
        '<w:bottom w:val="thickThinMediumGap" w:sz="24" w:space="24" w:color="000000"/>'
        '<w:right w:val="thickThinMediumGap" w:sz="24" w:space="24" w:color="000000"/>'
        "</w:pgBorders>"
    )
    cover_sectPr.append(pg_borders)
    p_sec_end_el.find(qn("w:pPr")).append(cover_sectPr)
    body.insert(1, p_sec_end_el)
    # Note: Do NOT touch first_p.page_break_before here; TOC (<w:sdt>) sits at index 2 right after Section 0!


def _insert_toc_sdt_before(anchor_p, title: str, instruction: str, placeholder: str,
                           font_name: str = "Times New Roman", body_color: str = "#000000",
                           page_break_before: bool = False):
    """
    Insert a native Microsoft Word Structured Document Tag (<w:sdt>) Table of Contents block
    so Word shows the interactive gray frame and 1-click 'Update Table...' button at the top.
    """
    hex_col = (body_color or "#000000").strip().lstrip("#") or "000000"
    pb_xml = "<w:pageBreakBefore/>" if page_break_before else ""
    escaped_title = (
        title.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    )
    escaped_instr = (
        instruction.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    )
    escaped_ph = (
        placeholder.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    )

    sdt_xml = (
        f'<w:sdt {nsdecls("w")}>'
        '<w:sdtPr>'
        '<w:docPartObj>'
        '<w:docPartGallery w:val="Table of Contents"/>'
        '<w:docPartUnique/>'
        '</w:docPartObj>'
        '</w:sdtPr>'
        '<w:sdtContent>'
        '<w:p>'
        f'<w:pPr>{pb_xml}<w:jc w:val="center"/><w:spacing w:before="120" w:after="200"/><w:ind w:firstLine="0"/></w:pPr>'
        '<w:r>'
        f'<w:rPr><w:rFonts w:ascii="{font_name}" w:hAnsi="{font_name}" w:cs="{font_name}" w:eastAsia="{font_name}"/>'
        f'<w:b/><w:color w:val="{hex_col}"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>'
        f'<w:t>{escaped_title}</w:t>'
        '</w:r>'
        '</w:p>'
        '<w:p>'
        '<w:pPr><w:spacing w:after="200"/><w:ind w:firstLine="0"/></w:pPr>'
        '<w:r>'
        f'<w:rPr><w:rFonts w:ascii="{font_name}" w:hAnsi="{font_name}" w:cs="{font_name}" w:eastAsia="{font_name}"/>'
        f'<w:color w:val="{hex_col}"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>'
        '<w:fldChar w:fldCharType="begin" w:dirty="true"/>'
        '</w:r>'
        '<w:r>'
        f'<w:rPr><w:rFonts w:ascii="{font_name}" w:hAnsi="{font_name}" w:cs="{font_name}" w:eastAsia="{font_name}"/>'
        f'<w:color w:val="{hex_col}"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>'
        f'<w:instrText xml:space="preserve"> {escaped_instr} </w:instrText>'
        '</w:r>'
        '<w:r>'
        f'<w:rPr><w:rFonts w:ascii="{font_name}" w:hAnsi="{font_name}" w:cs="{font_name}" w:eastAsia="{font_name}"/>'
        f'<w:color w:val="{hex_col}"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>'
        '<w:fldChar w:fldCharType="separate"/>'
        '</w:r>'
        '<w:r>'
        f'<w:rPr><w:rFonts w:ascii="{font_name}" w:hAnsi="{font_name}" w:cs="{font_name}" w:eastAsia="{font_name}"/>'
        '<w:i/><w:color w:val="64748B"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>'
        f'<w:t>{escaped_ph}</w:t>'
        '</w:r>'
        '<w:r>'
        f'<w:rPr><w:rFonts w:ascii="{font_name}" w:hAnsi="{font_name}" w:cs="{font_name}" w:eastAsia="{font_name}"/>'
        f'<w:color w:val="{hex_col}"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>'
        '<w:fldChar w:fldCharType="end"/>'
        '</w:r>'
        '</w:p>'
        '</w:sdtContent>'
        '</w:sdt>'
    )
    sdt_el = parse_xml(sdt_xml)
    anchor_p._p.addprevious(sdt_el)


def _add_toc_field(paragraph, instruction: str, placeholder: str, font_name: str = "Times New Roman"):
    """Insert a standards-compliant Word complex field (each fldChar/instrText in its own w:r)."""
    r_begin = paragraph.add_run()
    _set_run_font(r_begin, font_name, 13, "#000000")
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    fld_begin.set(qn("w:dirty"), "true")
    r_begin._r.append(fld_begin)

    r_instr = paragraph.add_run()
    _set_run_font(r_instr, font_name, 13, "#000000")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = f" {instruction} "
    r_instr._r.append(instr)

    r_sep = paragraph.add_run()
    _set_run_font(r_sep, font_name, 13, "#000000")
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    r_sep._r.append(fld_sep)

    r_placeholder = paragraph.add_run(placeholder)
    _set_run_font(r_placeholder, font_name, 12, "#64748b", italic=True)

    r_end = paragraph.add_run()
    _set_run_font(r_end, font_name, 13, "#000000")
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    r_end._r.append(fld_end)


def _enable_update_fields_on_open(doc: Document):
    settings = doc.settings.element
    existing = settings.find(qn("w:updateFields"))
    if existing is None:
        el = OxmlElement("w:updateFields")
        el.set(qn("w:val"), "true")
        settings.append(el)
    else:
        existing.set(qn("w:val"), "true")


def _remove_paragraph(paragraph):
    p = paragraph._element
    parent = p.getparent()
    if parent is not None:
        parent.remove(p)


def _clear_shading_and_highlight(paragraph):
    pPr = paragraph._p.find(qn("w:pPr"))
    if pPr is not None:
        shd = pPr.find(qn("w:shd"))
        if shd is not None:
            pPr.remove(shd)
    for r in paragraph.runs:
        rPr = r._r.find(qn("w:rPr"))
        if rPr is not None:
            for tag in ("w:shd", "w:highlight"):
                node = rPr.find(qn(tag))
                if node is not None:
                    rPr.remove(node)


def _fit_images_in_paragraph(paragraph, max_width_cm: float):
    max_emu = int(Cm(max_width_cm))
    for extent in paragraph._p.xpath(".//wp:extent"):
        try:
            cx = int(extent.get("cx", "0"))
            cy = int(extent.get("cy", "0"))
            if cx > max_emu and cx > 0:
                ratio = max_emu / cx
                extent.set("cx", str(max_emu))
                extent.set("cy", str(int(cy * ratio)))
        except (ValueError, TypeError):
            pass


def _style_table(table, font_name: str, font_size: float, max_width_cm: float):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    tblPr = table._tbl.tblPr
    if tblPr is not None:
        # Tasteful moderate-contrast academic table borders
        existing_borders = tblPr.find(qn("w:tblBorders"))
        if existing_borders is not None:
            tblPr.remove(existing_borders)
        borders = parse_xml(
            f'<w:tblBorders {nsdecls("w")}>'
            '<w:top w:val="single" w:sz="8" w:space="0" w:color="1F4E79"/>'
            '<w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
            '<w:bottom w:val="single" w:sz="8" w:space="0" w:color="1F4E79"/>'
            '<w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
            '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
            '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
            "</w:tblBorders>"
        )
        tblPr.append(borders)

        # Fit table width to 100% of page content width
        existing_w = tblPr.find(qn("w:tblW"))
        if existing_w is not None:
            tblPr.remove(existing_w)
        tbl_w = OxmlElement("w:tblW")
        tbl_w.set(qn("w:w"), "5000")
        tbl_w.set(qn("w:type"), "pct")
        tblPr.append(tbl_w)

    cell_size = max(10.5, min(font_size - 1.0, 12.0))
    for row_idx, row in enumerate(table.rows):
        trPr = row._tr.get_or_add_trPr()
        if trPr.find(qn("w:cantSplit")) is None:
            trPr.append(OxmlElement("w:cantSplit"))
        if row_idx == 0 and trPr.find(qn("w:tblHeader")) is None:
            trPr.append(OxmlElement("w:tblHeader"))

        fill_hex = "E6EEF7" if row_idx == 0 else ("F8FAFC" if row_idx % 2 == 0 else "FFFFFF")
        txt_color = "#1B365D" if row_idx == 0 else "#000000"
        for cell in row.cells:
            tcPr = cell._tc.get_or_add_tcPr()
            old_shd = tcPr.find(qn("w:shd"))
            if old_shd is not None:
                tcPr.remove(old_shd)
            tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:val="clear" w:color="auto" w:fill="{fill_hex}"/>'))
            for p in cell.paragraphs:
                p.paragraph_format.space_before = Pt(3)
                p.paragraph_format.space_after = Pt(3)
                p.paragraph_format.line_spacing = 1.15
                p.paragraph_format.first_line_indent = Cm(0)
                for r in p.runs:
                    _set_run_font(
                        r,
                        font_name=font_name,
                        font_size=cell_size,
                        color_hex=txt_color,
                        bold=True if row_idx == 0 else None,
                    )


def _add_page_number_to_hf(hf, align: WD_ALIGN_PARAGRAPH, font_name: str, font_size: float = 12.0):
    # Clear existing runs/paragraphs cleanly
    for p in list(hf.paragraphs)[1:]:
        _remove_paragraph(p)
    p = hf.paragraphs[0]
    p.text = ""
    p.alignment = align
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)

    r_begin = p.add_run()
    _set_run_font(r_begin, font_name, font_size, "#000000")
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    r_begin._r.append(fld_begin)

    r_instr = p.add_run()
    _set_run_font(r_instr, font_name, font_size, "#000000")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    r_instr._r.append(instr)

    r_sep = p.add_run()
    _set_run_font(r_sep, font_name, font_size, "#000000")
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    r_sep._r.append(fld_sep)

    r_end = p.add_run()
    _set_run_font(r_end, font_name, font_size, "#000000")
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    r_end._r.append(fld_end)


def _clear_hf(hf):
    for p in list(hf.paragraphs)[1:]:
        _remove_paragraph(p)
    if hf.paragraphs:
        hf.paragraphs[0].text = ""


def _set_section_pg_num(section, start_at: int | None, fmt: str = "decimal"):
    sectPr = section._sectPr
    pgNumType = sectPr.find(qn("w:pgNumType"))
    if pgNumType is None:
        pgNumType = OxmlElement("w:pgNumType")
        sectPr.append(pgNumType)
    pgNumType.set(qn("w:fmt"), "lowerRoman" if fmt == "roman" else "decimal")
    if start_at is not None:
        pgNumType.set(qn("w:start"), str(int(start_at)))
    elif qn("w:start") in pgNumType.attrib:
        del pgNumType.attrib[qn("w:start")]


def _insert_section_break_before_paragraph(doc: Document, paragraph):
    """
    Insert a Next Page section break immediately before `paragraph` by placing
    a cloned sectPr inside the preceding paragraph's pPr (or a newly inserted
    empty paragraph before `paragraph`).
    """
    prev_p = paragraph.insert_paragraph_before("")
    prev_p.paragraph_format.space_before = Pt(0)
    prev_p.paragraph_format.space_after = Pt(0)
    prev_p.paragraph_format.line_spacing = 1.0

    # Clone the document's last sectPr so page dimensions & margins match
    base_sectPr = copy.deepcopy(doc.sections[-1]._sectPr)
    # Remove any header/footer references from cloned sectPr so they can be set cleanly
    for tag in ("w:headerReference", "w:footerReference", "w:pgNumType"):
        for node in base_sectPr.findall(qn(tag)):
            base_sectPr.remove(node)

    sect_type = base_sectPr.find(qn("w:type"))
    if sect_type is None:
        sect_type = OxmlElement("w:type")
        base_sectPr.append(sect_type)
    sect_type.set(qn("w:val"), "nextPage")

    pPr = prev_p._p.get_or_add_pPr()
    pPr.append(base_sectPr)


# ---------------------------------------------------------------------------
# Public API 1: Analyze document
# ---------------------------------------------------------------------------

def analyze_docx(data: bytes) -> dict[str, Any]:
    doc = Document(io.BytesIO(data))

    # Detect most common body font size
    size_counter: Counter[float] = Counter()
    for p in doc.paragraphs:
        txt = p.text.strip()
        if len(txt) >= 40:
            sz = _paragraph_font_size(p)
            if sz:
                size_counter[sz] += len(txt)
    body_size = size_counter.most_common(1)[0][0] if size_counter else 13.0

    paragraphs_out = []
    captions_out = []

    for idx, p in enumerate(doc.paragraphs):
        raw = p.text
        txt = re.sub(r"\s+", " ", raw).strip()
        if not txt:
            continue

        is_bold = _paragraph_is_bold(p)
        sz = _paragraph_font_size(p) or body_size
        existing_h = _get_existing_heading_level(p)
        has_img = _has_image(p)

        # Check captions first
        cap_type = None
        if len(txt) <= 220:
            if RE_CAPTION_TABLE.match(txt):
                cap_type = "table"
            elif RE_CAPTION_CHART.match(txt):
                cap_type = "chart"
            elif RE_CAPTION_FIGURE.match(txt):
                cap_type = "figure"

        if cap_type:
            captions_out.append({
                "id": idx,
                "text": txt,
                "type": cap_type,
                "selected": True,
            })

        # Heuristic scoring for Headings
        score = 0
        level = None
        reasons = []

        is_cover_line = bool(RE_COVER_NOISE.match(txt)) and idx < 45
        is_non_toc_list = bool(RE_NON_TOC_HEADING.match(txt))

        if cap_type is None and not is_cover_line and not is_non_toc_list and len(txt) <= 180 and not has_img:
            if RE_CHAPTER.match(txt):
                score += 90
                level = 1
                reasons.append("Mẫu CHƯƠNG/PHẦN")
            elif RE_FRONT_BACK_H1.match(txt):
                score += 85
                level = 1
                reasons.append("Mục chuẩn tiểu luận")
            elif RE_H3_NUM.match(txt):
                score += 80
                level = 3
                reasons.append("Đánh số cấp 3 (x.y.z)")
            elif RE_H2_NUM.match(txt):
                score += 82
                level = 2
                reasons.append("Đánh số cấp 2 (x.y)")
            elif RE_H1_NUM.match(txt) and (is_bold or txt.isupper()):
                score += 65
                level = 1
                reasons.append("Đánh số cấp 1 + in đậm/hoa")

            if existing_h is not None:
                score += 50
                if level is None:
                    level = existing_h
                reasons.append(f"Đã có Style Heading {existing_h}")

            if is_bold and len(txt) <= 120 and not txt.endswith((".", ";", ",", ":")):
                score += 20
                reasons.append("In đậm & ngắn")

            if sz > body_size + 0.5 and len(txt) <= 120:
                score += 25
                reasons.append(f"Cỡ chữ lớn hơn thân bài ({sz}pt)")

            if txt.isupper() and 5 <= len(txt) <= 100:
                score += 20
                reasons.append("IN HOA")

            if level is None and score >= 45:
                level = 1 if (txt.isupper() or sz >= body_size + 2) else 2

        is_heading = score >= 55 and level is not None
        is_candidate = (not is_heading) and score >= 35 and level is not None
        uncertain = is_candidate or (is_heading and score < 70)

        paragraphs_out.append({
            "id": idx,
            "text": txt,
            "score": score,
            "level": level or 2,
            "heading": is_heading,
            "candidate": is_candidate,
            "uncertain": uncertain,
            "reasons": reasons,
            "caption_type": cap_type,
        })

    return {
        "body_size": body_size,
        "total_paragraphs": len(doc.paragraphs),
        "total_tables": len(doc.tables),
        "paragraphs": paragraphs_out,
        "captions": captions_out,
    }


# ---------------------------------------------------------------------------
# Public API 2: Scan common text/punctuation errors
# ---------------------------------------------------------------------------

def scan_errors(data: bytes) -> dict[str, Any]:
    doc = Document(io.BytesIO(data))
    issues = []
    empty_streak = 0

    for idx, p in enumerate(doc.paragraphs):
        raw = p.text
        stripped = raw.strip()
        if not stripped:
            if not _has_image(p):
                empty_streak += 1
                if empty_streak == 2:
                    issues.append({
                        "id": idx,
                        "type": "Dòng trống thừa",
                        "snippet": "(Nhiều phím Enter liên tiếp có thể gây trang trắng)",
                    })
            continue
        empty_streak = 0

        if "  " in stripped:
            issues.append({
                "id": idx,
                "type": "Dấu cách kép",
                "snippet": stripped[:110],
            })
        if re.search(r"\s+[,.;:?!]", stripped):
            issues.append({
                "id": idx,
                "type": "Khoảng trắng trước dấu câu",
                "snippet": stripped[:110],
            })
        if re.search(r"[,;?!][^\s\d\"'\)\]\.,;?!]", stripped):
            issues.append({
                "id": idx,
                "type": "Thiếu dấu cách sau dấu câu",
                "snippet": stripped[:110],
            })

        if len(issues) >= 80:
            break

    return {"count": len(issues), "issues": issues}


# ---------------------------------------------------------------------------
# Public API 3: Format document
# ---------------------------------------------------------------------------

ALIGN_MAP = {
    "justify": WD_ALIGN_PARAGRAPH.JUSTIFY,
    "left": WD_ALIGN_PARAGRAPH.LEFT,
    "center": WD_ALIGN_PARAGRAPH.CENTER,
    "right": WD_ALIGN_PARAGRAPH.RIGHT,
}


def format_docx(data: bytes, options: dict[str, Any]) -> tuple[bytes, dict[str, int]]:
    doc = Document(io.BytesIO(data))

    font_name = options.get("font_name", "Times New Roman")
    font_size = float(options.get("font_size", 13.0))
    body_color = options.get("body_color", "#000000")
    apply_font = bool(options.get("apply_font", True))
    apply_margins = bool(options.get("apply_margins", True))
    apply_paragraph = bool(options.get("apply_paragraph", True))
    apply_heading_look = bool(options.get("apply_heading_look", True))
    apply_page_breaks = bool(options.get("apply_page_breaks", True))
    clean_file = bool(options.get("clean_file", True))
    sort_references = bool(options.get("sort_references", False))

    margin_left = float(options.get("margin_left", 3.5))
    margin_right = float(options.get("margin_right", 2.0))
    margin_top = float(options.get("margin_top", 2.5))
    margin_bottom = float(options.get("margin_bottom", 2.5))

    alignment_key = options.get("alignment", "justify")
    body_align = ALIGN_MAP.get(alignment_key, WD_ALIGN_PARAGRAPH.JUSTIFY)
    line_spacing = float(options.get("line_spacing", 1.5))
    space_before = float(options.get("para_space_before", 0.0))
    space_after = float(options.get("para_space_after", 6.0))
    first_line_indent = float(options.get("first_line_indent", 1.27))
    keep_centered = bool(options.get("keep_centered", True))

    # Selected headings: { paragraph_id (int): level (1|2|3) }
    heading_map: dict[int, int] = {}
    for item in options.get("headings", []):
        try:
            heading_map[int(item["id"])] = int(item["level"])
        except (KeyError, ValueError, TypeError):
            pass

    # Selected captions: { paragraph_id (int): type ('table'|'figure'|'chart') }
    caption_map: dict[int, str] = {}
    for item in options.get("captions", []):
        try:
            caption_map[int(item["id"])] = str(item.get("type", "figure"))
        except (KeyError, ValueError, TypeError):
            pass

    # Map original paragraph index -> paragraph object reference (stable even if paragraphs are added/removed)
    orig_paragraphs = list(doc.paragraphs)
    idx_to_p = {i: p for i, p in enumerate(orig_paragraphs)}

    # 1. Configure base styles
    if apply_font:
        _set_style_font(doc.styles["Normal"], font_name, font_size, body_color)

    heading_styles_cfg = options.get("heading_styles", {})
    default_h_cfg = {
        1: {"size": 14, "align": "center", "color": "#000000", "before": 12, "after": 6, "bold": True, "italic": False, "upper": True},
        2: {"size": 13, "align": "left", "color": "#000000", "before": 8, "after": 6, "bold": True, "italic": False, "upper": False},
        3: {"size": 13, "align": "left", "color": "#000000", "before": 6, "after": 6, "bold": True, "italic": True, "upper": False},
    }

    for lvl in (1, 2, 3):
        cfg = {**default_h_cfg[lvl], **heading_styles_cfg.get(str(lvl), {})}
        st = _ensure_paragraph_style(doc, f"Heading {lvl}")
        _set_style_outline_lvl(st, lvl - 1)
        if apply_heading_look:
            _set_style_font(
                st,
                font_name=font_name,
                font_size=float(cfg["size"]),
                color_hex=cfg["color"],
                bold=bool(cfg["bold"]),
                italic=bool(cfg["italic"]),
            )
            st.paragraph_format.space_before = Pt(float(cfg["before"]))
            st.paragraph_format.space_after = Pt(float(cfg["after"]))
            st.paragraph_format.keep_with_next = True
            st.paragraph_format.first_line_indent = Cm(0)

    # Ensure custom caption styles so Word TOC \t works without needing SEQ fields
    cap_style_names = {
        "table": "Caption Table",
        "figure": "Caption Figure",
        "chart": "Caption Chart",
    }
    for ctype, sname in cap_style_names.items():
        st = _ensure_paragraph_style(doc, sname, "Normal")
        _set_style_font(
            st,
            font_name=font_name,
            font_size=max(11.0, font_size - 1.0),
            color_hex=body_color,
            bold=(ctype == "table"),
            italic=(ctype != "table"),
        )
        st.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
        st.paragraph_format.space_before = Pt(4)
        st.paragraph_format.space_after = Pt(6)
        st.paragraph_format.first_line_indent = Cm(0)

    # 2. Apply page setup (A4 + margins)
    content_width_cm = 21.0 - margin_left - margin_right
    for sec in doc.sections:
        sec.page_width = Cm(21.0)
        sec.page_height = Cm(29.7)
        if apply_margins:
            sec.left_margin = Cm(margin_left)
            sec.right_margin = Cm(margin_right)
            sec.top_margin = Cm(margin_top)
            sec.bottom_margin = Cm(margin_bottom)

    # 3. Format paragraphs (headings, captions, images, body)
    h1_paragraphs = []
    first_heading_p = None
    ref_heading_idx = None

    for idx, p in enumerate(orig_paragraphs):
        txt = p.text.strip()
        is_img = _has_image(p)

        if clean_file:
            _clear_shading_and_highlight(p)

        if is_img:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.first_line_indent = Cm(0)
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(4)
            _fit_images_in_paragraph(p, max(10.0, content_width_cm - 0.5))
            if not txt:
                continue

        if idx in heading_map:
            lvl = heading_map[idx]
            cfg = {**default_h_cfg[lvl], **heading_styles_cfg.get(str(lvl), {})}
            p.style = doc.styles[f"Heading {lvl}"]
            if first_heading_p is None:
                first_heading_p = p
            if lvl == 1:
                h1_paragraphs.append((idx, p))
                if re.search(r"TÀI\s+LIỆU\s+THAM\s+KHẢO", txt, re.IGNORECASE):
                    ref_heading_idx = idx

            if apply_heading_look:
                if bool(cfg.get("upper")):
                    for r in p.runs:
                        if r.text:
                            r.text = r.text.upper()
                align_choice = cfg.get("align", "keep")
                if align_choice in ALIGN_MAP:
                    p.alignment = ALIGN_MAP[align_choice]
                p.paragraph_format.space_before = Pt(float(cfg["before"]))
                p.paragraph_format.space_after = Pt(float(cfg["after"]))
                p.paragraph_format.line_spacing = 1.3
                p.paragraph_format.first_line_indent = Cm(0)
                p.paragraph_format.keep_with_next = True
                for r in p.runs:
                    _set_run_font(
                        r,
                        font_name=font_name,
                        font_size=float(cfg["size"]),
                        color_hex=cfg["color"],
                        bold=bool(cfg["bold"]),
                        italic=bool(cfg["italic"]),
                    )
            continue

        if idx in caption_map:
            ctype = caption_map[idx]
            p.style = doc.styles[cap_style_names.get(ctype, "Caption Figure")]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.first_line_indent = Cm(0)
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(6)
            for r in p.runs:
                _set_run_font(
                    r,
                    font_name=font_name,
                    font_size=max(11.0, font_size - 1.0),
                    color_hex=body_color,
                    bold=(ctype == "table"),
                    italic=(ctype != "table"),
                )
            continue

        # Body paragraph — clear any stray Heading style / outlineLvl so TOC & Navigation Pane stay 100% clean
        _clear_paragraph_outline(doc, p)
        if not txt:
            continue

        if clean_file:
            for r in p.runs:
                if "  " in r.text:
                    r.text = re.sub(r" {2,}", " ", r.text)

        if apply_font:
            for r in p.runs:
                _set_run_font(r, font_name=font_name, font_size=font_size, color_hex=body_color)

        if apply_paragraph:
            was_centered = (p.alignment == WD_ALIGN_PARAGRAPH.CENTER)
            if not (keep_centered and was_centered):
                p.alignment = body_align
                # Only indent normal prose (not bullet/numbered lists)
                is_list = bool(p._p.xpath("./w:pPr/w:numPr")) or bool(re.match(r"^[-•+*–]\s+", txt))
                p.paragraph_format.first_line_indent = Cm(0 if is_list else first_line_indent)
            else:
                p.paragraph_format.first_line_indent = Cm(0)
            p.paragraph_format.line_spacing = line_spacing
            p.paragraph_format.space_before = Pt(space_before)
            p.paragraph_format.space_after = Pt(space_after)

    # 4. Style tables cleanly
    for tbl in doc.tables:
        _style_table(tbl, font_name=font_name, font_size=font_size, max_width_cm=content_width_cm)

    # 5. Optional: Sort references A-Z under TÀI LIỆU THAM KHẢO
    if sort_references and ref_heading_idx is not None:
        ref_ps = []
        for idx in range(ref_heading_idx + 1, len(orig_paragraphs)):
            if idx in heading_map:
                break
            p = orig_paragraphs[idx]
            if p.text.strip():
                ref_ps.append(p)
        if len(ref_ps) >= 2:
            # Strip leading [1] or 1. for alphabetical comparison
            texts = [p.text.strip() for p in ref_ps]
            cleaned_pairs = []
            for t in texts:
                core = re.sub(r"^(\[\d+\]|\d+[.)])\s*", "", t)
                cleaned_pairs.append((core.lower(), core))
            cleaned_pairs.sort(key=lambda x: x[0])
            for i, (p, (_, core)) in enumerate(zip(ref_ps, cleaned_pairs), start=1):
                p.text = f"[{i}] {core}"
                p.paragraph_format.first_line_indent = Cm(0)
                for r in p.runs:
                    _set_run_font(r, font_name, font_size, body_color)

    # 6. Clean excessive consecutive empty paragraphs
    removed_blanks = 0
    if clean_file:
        blank_streak = 0
        for p in list(doc.paragraphs):
            if not p.text.strip() and not _has_image(p):
                blank_streak += 1
                if blank_streak >= 2:
                    _remove_paragraph(p)
                    removed_blanks += 1
            else:
                blank_streak = 0

    # 7. Page breaks before selected H1s
    if apply_page_breaks:
        h1_new_page = bool(options.get("h1_new_page", True))
        h1_break_ids = set(int(x) for x in options.get("h1_break_ids", []) if str(x).isdigit())
        for idx, p in h1_paragraphs:
            if h1_break_ids:
                should_break = idx in h1_break_ids
            else:
                should_break = h1_new_page
            if should_break:
                p.paragraph_format.page_break_before = True

    # 8. Insert TOC & Lists of Tables / Figures / Charts
    insert_toc = bool(options.get("toc", True))
    toc_levels = int(options.get("toc_levels", 3))
    toc_position = str(options.get("toc_position", "first_heading"))
    list_table = bool(options.get("list_table", False))
    list_figure = bool(options.get("list_figure", False))
    list_chart = bool(options.get("list_chart", False))
    lists_position = str(options.get("lists_position", "after_toc"))
    lists_own_page = bool(options.get("lists_own_page", True))

    # Find anchor paragraph for TOC insertion
    anchor_p = None
    if toc_position == "start":
        anchor_p = doc.paragraphs[0] if doc.paragraphs else None
    elif toc_position.startswith("before:"):
        try:
            target_id = int(toc_position.split(":", 1)[1])
            anchor_p = idx_to_p.get(target_id)
        except ValueError:
            anchor_p = first_heading_p
    else:
        anchor_p = first_heading_p or (doc.paragraphs[0] if doc.paragraphs else None)

    blocks_to_insert: list[tuple[str, str, str]] = []
    list_blocks: list[tuple[str, str, str]] = []
    if list_table:
        list_blocks.append((
            "DANH MỤC BẢNG",
            'TOC \\h \\z \\t "Caption Table,1"',
            "[Nhấn chuột phải → Update Field để cập nhật Danh mục bảng]",
        ))
    if list_figure:
        list_blocks.append((
            "DANH MỤC HÌNH ẢNH",
            'TOC \\h \\z \\t "Caption Figure,1"',
            "[Nhấn chuột phải → Update Field để cập nhật Danh mục hình ảnh]",
        ))
    if list_chart:
        list_blocks.append((
            "DANH MỤC BIỂU ĐỒ",
            'TOC \\h \\z \\t "Caption Chart,1"',
            "[Nhấn chuột phải → Update Field để cập nhật Danh mục biểu đồ]",
        ))

    toc_block = (
        "MỤC LỤC",
        f'TOC \\o "1-{toc_levels}" \\h \\z \\u',
        "[Nhấn chuột phải → Update Field để Word tự điền Mục lục và số trang]",
    )

    if lists_position == "before_toc":
        blocks_to_insert.extend(list_blocks)
        if insert_toc:
            blocks_to_insert.append(toc_block)
    else:
        if insert_toc:
            blocks_to_insert.append(toc_block)
        blocks_to_insert.extend(list_blocks)

    # Remove tiny leading empty paragraphs before TOC so TOC sits right at top of Page 2 with zero blank pages
    if blocks_to_insert and anchor_p is not None:
        body = doc.element.body
        for child in list(body):
            if child is anchor_p._p:
                break
            if child.tag == qn("w:p"):
                has_text = "".join(child.itertext()).strip()
                has_media = bool(child.xpath(".//*[local-name()='drawing' or local-name()='pict' or local-name()='sectPr']"))
                if not has_text and not has_media:
                    body.remove(child)

        if insert_toc:
            _remove_existing_tocs(doc)
        for b_idx, (title, instr, placeholder) in enumerate(blocks_to_insert):
            _insert_toc_sdt_before(
                anchor_p,
                title=title,
                instruction=instr,
                placeholder=placeholder,
                font_name=font_name,
                body_color=body_color,
                page_break_before=(b_idx > 0 and lists_own_page),
            )

        # Put anchor on a new page after TOC/lists (cleared below if a nextPage Section Break is inserted right before it)
        anchor_p.paragraph_format.page_break_before = True

    if bool(options.get("update_fields", True)) and blocks_to_insert:
        _enable_update_fields_on_open(doc)

    # 8b. Optional Cover Page (Mục 0. Ảnh Bìa — creates Section 0 with framed double border)
    cover_cfg = options.get("cover_page") or {}
    cover_inserted = False
    if bool(cover_cfg.get("enabled", False)):
        _insert_cover_page(doc, cover_cfg, font_name=font_name, body_color=body_color)
        cover_inserted = True

    # 9. Section-based Page Numbering
    if bool(options.get("page_numbers", True)):
        pn_start = str(options.get("pn_start", "first_heading"))
        pn_start_at = int(options.get("pn_start_at", 1))
        pn_vertical = str(options.get("page_number_vertical", "footer"))
        pn_align = ALIGN_MAP.get(str(options.get("page_number_align", "center")), WD_ALIGN_PARAGRAPH.CENTER)
        pn_format = str(options.get("page_number_format", "decimal"))

        split_target_p = None
        if pn_start == "first_heading" and first_heading_p is not None:
            split_target_p = first_heading_p
        elif pn_start.startswith("from:"):
            try:
                tid = int(pn_start.split(":", 1)[1])
                split_target_p = idx_to_p.get(tid)
            except ValueError:
                split_target_p = first_heading_p

        if split_target_p is not None and pn_start != "start":
            # Avoid blank page from having both nextPage section break AND page_break_before
            split_target_p.paragraph_format.page_break_before = False
            _insert_section_break_before_paragraph(doc, split_target_p)
            sections = doc.sections
            # Front section(s) (Cover + TOC): no page numbers
            for front_sec in sections[:-1]:
                front_sec.header.is_linked_to_previous = False
                front_sec.footer.is_linked_to_previous = False
                _clear_hf(front_sec.header)
                _clear_hf(front_sec.footer)
            # Content section: independent header/footer + numbered starting at pn_start_at
            content_sec = sections[-1]
            content_sec.header.is_linked_to_previous = False
            content_sec.footer.is_linked_to_previous = False
            _clear_hf(content_sec.header)
            _clear_hf(content_sec.footer)
            target_hf = content_sec.header if pn_vertical == "header" else content_sec.footer
            _add_page_number_to_hf(target_hf, pn_align, font_name)
            _set_section_pg_num(content_sec, pn_start_at, pn_format)
        else:
            sections = doc.sections
            start_idx = 1 if cover_inserted and len(sections) > 1 else 0
            for front_sec in sections[:start_idx]:
                _clear_hf(front_sec.header)
                _clear_hf(front_sec.footer)
            for sec in sections[start_idx:]:
                sec.header.is_linked_to_previous = False
                sec.footer.is_linked_to_previous = False
                _clear_hf(sec.header)
                _clear_hf(sec.footer)
                target_hf = sec.header if pn_vertical == "header" else sec.footer
                _add_page_number_to_hf(target_hf, pn_align, font_name)
                _set_section_pg_num(sec, pn_start_at, pn_format)

    out = io.BytesIO()
    doc.save(out)
    stats = {
        "headings_applied": len(heading_map),
        "captions_applied": len(caption_map),
        "tables_styled": len(doc.tables),
        "blanks_removed": removed_blanks,
    }
    return out.getvalue(), stats
