import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.matcher import extract_skills, match_jobs, tfidf_similarity
from app.parser import extract_profile, extract_text


def test_extracts_and_resolves_synonyms():
    s = extract_skills("Built apps with JS, ReactJS, Postgres, Sklearn and Node.js. Solid DSA. Java and Python.")
    assert {"JavaScript", "React", "PostgreSQL", "Scikit-learn", "Node.js", "Data Structures", "Java", "Python"} <= set(s)


def test_java_is_not_javascript():
    s = extract_skills("I only know JavaScript")
    assert "JavaScript" in s and "Java" not in s


def test_spec_example_is_sixty_percent():
    job = {"id": 1, "description": "", "skills": [{"name": n, "weight": 1} for n in
           ["Python", "SQL", "Machine Learning", "Pandas", "TensorFlow"]]}
    r = match_jobs(["Python", "SQL", "Pandas"], [job])[0]
    assert r["score_components"]["skills"] == 60.0
    assert r["score"] == 49.5
    assert r["missing"] == ["Machine Learning", "TensorFlow"]


def test_weights_change_score():
    job = {"id": 1, "skills": [{"name": "Java", "weight": 3}, {"name": "Git", "weight": 1}]}
    assert match_jobs(["Java"], [job])[0]["score"] == 60.0


def test_tfidf_prefers_relevant_doc():
    sims = tfidf_similarity("react javascript frontend css", ["react frontend css developer", "tensorflow model training"])
    assert sims[0] > sims[1]


def test_tf_is_not_tensorflow_and_node_word_is_not_node_js():
    skills = extract_skills("Used tf.compute while building a node-based visual tree.")
    assert "TensorFlow" not in skills
    assert "Node.js" not in skills


def test_preferred_skills_are_explained_separately():
    job = {"id": 2, "description": "", "skills": [
        {"name": "Java", "weight": 3, "required": True},
        {"name": "Git", "weight": 1, "required": False},
    ]}
    result = match_jobs(["Java", "Git"], [job])[0]
    assert result["matched"] == ["Java"]
    assert result["preferred_matched"] == ["Git"]
    assert result["score_components"]["skills"] == 100.0
    assert any("Preferred" in line for line in result["explanation"])


def test_match_score_uses_all_three_components():
    job = {"id": 3, "description": "Build React interfaces for the web", "experience_level": "Entry-level",
           "skills": [{"name": "React", "weight": 1}]}
    result = match_jobs(["React"], [job], "React developer building web interfaces")[0]
    components = result["score_components"]
    assert result["score"] == round(.7 * components["skills"] + .2 * components["semantic"] + .1 * components["experience"], 1)
    assert result["similarity_method"] in {"sentence-transformers", "tf-idf-fallback"}


def test_profile_extraction_keeps_fields_optional():
    profile = extract_profile("Casey Nguyen\ncasey@example.com\n+1 555 555 0100\nEducation\nB.Tech 2027\nProjects\nResume matcher")
    assert profile["name"] == "Casey Nguyen"
    assert profile["email"] == "casey@example.com"
    assert profile["graduation_year"] == "2027"
    assert profile["phone"]
    assert profile["education"] == ["B.Tech 2027"]
    assert profile["projects"] == ["Resume matcher"]


def test_rejects_a_pdf_with_wrong_file_signature():
    try:
        extract_text("resume.pdf", b"not a pdf")
    except ValueError as error:
        assert "valid PDF" in str(error)
    else:
        raise AssertionError("Invalid PDF was accepted")


def test_docx_tables_are_included_in_resume_text():
    import io
    from docx import Document
    document = Document()
    table = document.add_table(rows=1, cols=2)
    table.cell(0, 0).text = "Python"
    table.cell(0, 1).text = "Data analysis"
    buffer = io.BytesIO()
    document.save(buffer)
    assert "Python | Data analysis" in extract_text("resume.docx", buffer.getvalue())

