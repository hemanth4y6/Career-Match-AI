"""Resume text extraction and conservative, editable profile suggestions."""
import io
import re
import zipfile


def extract_text(filename: str, data: bytes) -> str:
    name = filename.lower()
    if name.endswith(".pdf"):
        if not data.startswith(b"%PDF-"):
            raise ValueError("This file does not appear to be a valid PDF.")
        import pymupdf as fitz
        try:
            with fitz.open(stream=data, filetype="pdf") as doc:
                text = "\n".join(page.get_text("text") for page in doc)
                if len(text.strip()) < 40:
                    try:
                        import pytesseract
                        pages = [page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False) for page in doc]
                        text = "\n".join(pytesseract.image_to_string(pixmap) for pixmap in pages)
                    except (ImportError, OSError, RuntimeError):
                        # Text extraction remains useful for normal PDFs. OCR is an optional extra.
                        pass
                if not text.strip():
                    raise ValueError("No readable text was found. Try a text-based PDF or paste the resume into a TXT file.")
                return text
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
        parts = [paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()]
        for table in document.tables:
            for row in table.rows:
                cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if cells:
                    parts.append(" | ".join(cells))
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
    years = re.findall(r"\b(?:19|20)\d{2}\b", text)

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

    name = lines[0] if lines and len(lines[0]) < 90 and not re.search(r"@|https?://|\d{5}", lines[0], re.I) else ""
    return {
        "name": name,
        "email": email.group(0) if email else "",
        "phone": phone.group(0).strip() if phone else "",
        "education": section("education"),
        "graduation_year": max(years) if years else "",
        "projects": section("projects"),
        "experience": section("experience"),
        "certifications": section("certifications"),
    }

