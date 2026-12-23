"""Resume text extraction and conservative, editable profile suggestions."""
import io
import os
from pathlib import Path
import re
import shutil
import subprocess
import zipfile


def _ocr_page(page):
    import pymupdf as fitz

    # Keep a single bounded raster in memory, including for oversized scans.
    scale = min(2.5, 3000 / max(page.rect.width, page.rect.height, 1))
    pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
    if shutil.which("tesseract"):
        import pytesseract
        from PIL import Image
        image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        text = pytesseract.image_to_string(image, timeout=20)
    elif os.name == "nt":
        helper = Path(__file__).with_name("windows_ocr.ps1")
        result = subprocess.run(
            ["powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy",
             "RemoteSigned", "-File", str(helper)],
            input=pix.tobytes("png"), capture_output=True, check=True,
            timeout=20, creationflags=subprocess.CREATE_NO_WINDOW,
        )
        text = result.stdout.decode("utf-8-sig")
    else:
        raise RuntimeError("No local OCR engine")
    # Uppercase I often becomes a lowercase L in scanned API names.
    return re.sub(r"\b(Fast|REST )?APl(s?)\b", r"\1API\2", text)


def _pdf_text(doc):
    pages = []
    for page in doc:
        text = page.get_text("text").strip()
        # Check each page separately. A cover page can have native text while
        # a subsequent page is a scan with only a selectable page number.
        if len(text) < 40 and page.get_image_info():
            try:
                scanned = _ocr_page(page).strip()
            except (ImportError, OSError, RuntimeError, subprocess.SubprocessError) as exc:
                if not text or text.isdigit():
                    raise ValueError(
                        f"Could not read scanned page {page.number + 1}. Enable Windows OCR, "
                        "install Tesseract, or upload a searchable PDF."
                    ) from exc
            else:
                if len(scanned) > len(text):
                    text = scanned
        if text:
            pages.append(text)
    if not pages:
        raise ValueError("No readable text was found. Try a clearer scan or a text-based PDF.")
    return "\n".join(pages)


def _word_lines(container):
    from docx.table import Table
    for item in container.iter_inner_content():
        if isinstance(item, Table):
            seen = set()
            for row in item.rows:
                cells = []
                for cell in row.cells:
                    if cell._tc in seen:  # Merged cells repeat across rows or columns.
                        continue
                    seen.add(cell._tc)
                    value = "\n".join(_word_lines(cell))
                    if value:
                        cells.append(value)
                if cells:
                    yield " | ".join(cells)
        elif item.text.strip():
            yield item.text.strip()


def _word_margins(document, location):
    seen = set()
    for section in document.sections:
        for prefix in ("first_page_", "", "even_page_"):
            if prefix == "first_page_" and not section.different_first_page_header_footer:
                continue
            if prefix == "even_page_" and not document.settings.odd_and_even_pages_header_footer:
                continue
            margin = getattr(section, prefix + location)
            if not margin.is_linked_to_previous:
                for line in _word_lines(margin):
                    if line not in seen:
                        seen.add(line)
                        yield line


def extract_text(filename: str, data: bytes) -> str:
    name = filename.lower()
    if name.endswith(".pdf"):
        if not data.startswith(b"%PDF-"):
            raise ValueError("This file does not appear to be a valid PDF.")
        import pymupdf as fitz
        try:
            with fitz.open(stream=data, filetype="pdf") as doc:
                return _pdf_text(doc)
        except ValueError:
            raise
        except Exception as exc:
            raise ValueError("This PDF could not be read. Try exporting it again or upload a DOCX/TXT file.") from exc
    if name.endswith(".docx"):
        if not zipfile.is_zipfile(io.BytesIO(data)):
            raise ValueError("This file does not appear to be a valid DOCX document.")
        import docx
        try:
            document = docx.Document(io.BytesIO(data))
        except Exception as exc:
            raise ValueError("This DOCX file could not be read. Try saving it again from your editor.") from exc
        parts = [*_word_margins(document, "header"), *_word_lines(document),
                 *_word_margins(document, "footer")]
        text = "\n".join(parts)
        if not text.strip():
            raise ValueError("No readable text was found in this DOCX file.")
        return text
    if name.endswith(".txt"):
        try:
            text = data.decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise ValueError("The TXT file must use UTF-8 text encoding.") from exc
        if not text.strip():
            raise ValueError("The TXT file is empty.")
        return text
    raise ValueError("Unsupported file type. Upload a PDF, DOCX or TXT file.")


def extract_profile(text: str) -> dict:
    """Return optional suggestions; users should be able to edit these values."""
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    email = re.search(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", text, re.I)
    phone = re.search(r"(?:\+?\d[\d\s().-]{7,}\d)", text)

    aliases = {
        "education": ("education", "academic background", "qualifications"),
        "projects": ("projects", "project experience"),
        "experience": ("experience", "employment", "work history", "internship"),
        "certifications": ("certifications", "certification", "credentials"),
    }
    header_names = [value for group in aliases.values() for value in group]
    header_names.extend(("skills", "technical skills", "soft skills", "summary", "profile", "objective", "awards", "interests"))
    header = re.compile(r"^\s*(?:" + "|".join(re.escape(value) for value in header_names) + r")\s*[:—-]?\s*$", re.I)

    def section(name):
        terms = aliases[name]
        start = next((index for index, line in enumerate(lines) if re.fullmatch(
            r"\s*(?:" + "|".join(re.escape(term) for term in terms) + r")\s*[:—-]?\s*", line, re.I)), None)
        if start is None:
            # Table-based resumes often put a section label and the first value on one row.
            return [line for line in lines if re.search(r"\b(?:" + "|".join(re.escape(term) for term in terms) + r")\b", line, re.I)][:8]
        values = []
        for line in lines[start + 1:]:
            if header.fullmatch(line):
                break
            values.append(line)
            if len(values) == 8:
                break
        return values

    education = section("education")
    year_context = education + [line for line in lines if re.search(
        r"\b(?:graduat(?:ed|ing|ion)|class of|b\.?tech|bachelor|master|degree)\b", line, re.I)]
    years = re.findall(r"\b(?:19|20)\d{2}\b", "\n".join(year_context))
    name = lines[0].split(" | ")[0] if lines else ""
    if len(name) >= 90 or header.fullmatch(name) or re.search(r"@|https?://|\d{5}", name, re.I):
        name = ""
    return {
        "name": name,
        "email": email.group(0) if email else "",
        "phone": phone.group(0).strip() if phone else "",
        "education": education,
        "graduation_year": max(years) if years else "",
        "projects": section("projects"),
        "experience": section("experience"),
        "certifications": section("certifications"),
    }
