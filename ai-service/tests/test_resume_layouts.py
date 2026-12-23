import io
import sys
from pathlib import Path

import pymupdf
import pytest
from docx import Document

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import parser


def make_pdf(*pages):
    with pymupdf.open() as doc:
        for text in pages:
            page = doc.new_page()
            if text:
                page.insert_text((50, 70), text)
            else:
                pix = pymupdf.Pixmap(pymupdf.csRGB, (0, 0, 100, 100), False)
                pix.clear_with(255)
                page.insert_image(page.rect, pixmap=pix)
        return doc.tobytes()


def test_mixed_pdf_uses_ocr_only_for_the_scan(monkeypatch):
    calls = []

    def recognize(page):
        calls.append(page.number)
        return "Docker, Git"

    monkeypatch.setattr(parser, "_ocr_page", recognize)
    data = make_pdf("Alex Example, Python and PostgreSQL developer", "", "SQL")
    text = parser.extract_text("mixed.pdf", data)
    assert text.splitlines() == ["Alex Example, Python and PostgreSQL developer", "Docker, Git", "SQL"]
    assert calls == [1]


def test_missing_ocr_reports_the_scanned_page(monkeypatch):
    def unavailable(page):
        raise RuntimeError("unavailable")

    monkeypatch.setattr(parser, "_ocr_page", unavailable)
    with pytest.raises(ValueError, match="scanned page 2"):
        parser.extract_text("mixed.pdf", make_pdf("Alex Example", ""))


def test_empty_scan_is_not_a_resume(monkeypatch):
    monkeypatch.setattr(parser, "_ocr_page", lambda page: "  ")
    with pytest.raises(ValueError, match="No readable text"):
        parser.extract_text("blank.pdf", make_pdf(""))


def test_word_header_merged_and_nested_cells_in_reading_order():
    doc = Document()
    doc.sections[0].header.paragraphs[0].text = "Alex Example"
    doc.sections[0].footer.paragraphs[0].text = "alex@example.invalid"
    doc.add_paragraph("Education")
    doc.add_paragraph("Computer Science, 2025")
    table = doc.add_table(rows=2, cols=2)
    table.cell(0, 0).merge(table.cell(0, 1)).text = "Skills"
    table.cell(1, 0).text = "Python"
    table.cell(1, 1).add_table(rows=1, cols=1).cell(0, 0).text = "Docker"
    doc.add_paragraph("Experience")
    doc.add_paragraph("Engineering intern, 2026")
    buf = io.BytesIO()
    doc.save(buf)
    text = parser.extract_text("table.docx", buf.getvalue())
    assert "Skills\nPython | Docker\nExperience" in text
    assert text.count("Skills") == 1
    profile = parser.extract_profile(text)
    assert profile["name"] == "Alex Example"
    assert profile["email"] == "alex@example.invalid"
    assert profile["graduation_year"] == "2025"


def test_work_dates_and_headings_are_not_profile_fields():
    profile = parser.extract_profile("Experience\nDeveloper in 2026")
    assert profile["name"] == profile["graduation_year"] == ""
