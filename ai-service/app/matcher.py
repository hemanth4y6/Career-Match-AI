"""Explainable matching with weighted skills, semantic similarity and experience fit."""
import logging
import math
import re
from collections import Counter
from functools import lru_cache

from .skills import TAXONOMY

_WORD = re.compile(r"[a-z][a-z0-9+#.]{1,}")
_STOP = set("the a an and or of to in for with on at by is are be as we you our your will this that from it".split())
_MODEL_UNAVAILABLE = False
logger = logging.getLogger("careermatch.ai")


def _build_patterns():
    pats = {}
    for canon, aliases in TAXONOMY.items():
        canonical = [canon.lower()] if len(canon) > 2 else []
        body = "|".join(re.escape(a) for a in sorted({*canonical, *aliases}, key=len, reverse=True))
        pats[canon] = re.compile(rf"(?<![a-z0-9+#])(?:{body})(?![a-z0-9+#])")
    return pats


_PATTERNS = _build_patterns()


def extract_skills(text: str) -> list[str]:
    text = text.lower()
    return sorted(canon for canon, pattern in _PATTERNS.items() if pattern.search(text))


def _tokens(text: str) -> list[str]:
    return [word for word in _WORD.findall(text.lower()) if word not in _STOP]


def tfidf_similarity(query: str, docs: list[str]) -> list[float]:
    """Cosine similarity using local TF-IDF as a lightweight fallback."""
    corpus = [_tokens(query)] + [_tokens(doc) for doc in docs]
    n = len(corpus)
    df = Counter(word for doc in corpus for word in set(doc))
    idf = {word: math.log((1 + n) / (1 + count)) + 1 for word, count in df.items()}

    def vector(doc):
        tf = Counter(doc)
        return {word: count / max(len(doc), 1) * idf[word] for word, count in tf.items()}

    def cosine(left, right):
        dot = sum(value * right.get(word, 0) for word, value in left.items())
        norm_left = math.sqrt(sum(value * value for value in left.values()))
        norm_right = math.sqrt(sum(value * value for value in right.values()))
        return dot / (norm_left * norm_right) if norm_left and norm_right else 0.0

    query_vector = vector(corpus[0])
    return [round(cosine(query_vector, vector(doc)), 4) for doc in corpus[1:]]


@lru_cache(maxsize=1)
def _embedding_model():
    from sentence_transformers import SentenceTransformer
    import os
    return SentenceTransformer(os.getenv("SEMANTIC_MODEL", "sentence-transformers/all-MiniLM-L6-v2"))


def semantic_similarity(query: str, docs: list[str]) -> tuple[list[float], str]:
    global _MODEL_UNAVAILABLE
    if not query.strip() or not docs:
        return [0.0] * len(docs), "sentence-transformers"
    if _MODEL_UNAVAILABLE:
        return tfidf_similarity(query, docs), "tf-idf-fallback"
    try:
        model = _embedding_model()
        vectors = model.encode([query, *docs], normalize_embeddings=True)
        return [round(max(0.0, min(1.0, float(vectors[0] @ vector))), 4) for vector in vectors[1:]], "sentence-transformers"
    except Exception as error:
        logger.warning("Sentence Transformer model unavailable; using TF-IDF fallback: %s", error)
        _MODEL_UNAVAILABLE = True
        return tfidf_similarity(query, docs), "tf-idf-fallback"


def semantic_model_status() -> str:
    if _MODEL_UNAVAILABLE:
        return "tf-idf-fallback"
    return "loaded" if _embedding_model.cache_info().currsize else "not-loaded"


def _experience_fit(resume_text: str, job: dict) -> float:
    requirement = job.get("experience_level") or ""
    years_req = re.search(r"(\d+)\s*\+?\s*years?", job.get("description", ""), re.I)
    years_req = int(years_req.group(1)) if years_req else 0
    if years_req:
        years = [int(y) for y in re.findall(r"\b(?:19|20)\d{2}\b", resume_text)]
        candidate_years = max(0, min(30, max(years) - min(years))) if len(years) >= 2 else 0
        return min(1.0, candidate_years / years_req) if candidate_years else 0.25
    if not requirement or requirement.lower() in {"entry", "entry-level", "internship", "any"}:
        return 0.75
    tokens = set(_tokens(resume_text))
    level_tokens = set(_tokens(requirement))
    return 1.0 if tokens & level_tokens else 0.5


def match_jobs(user_skills: list[str], jobs: list[dict], resume_text: str = "") -> list[dict]:
    """Final score = 70% weighted skill fit + 20% semantic + 10% experience fit."""
    have = {skill.lower() for skill in user_skills}
    similarities, similarity_method = semantic_similarity(resume_text, [job.get("description", "") for job in jobs])
    results = []
    for job, similarity in zip(jobs, similarities):
        required = [skill for skill in job.get("skills", []) if skill.get("required", True)]
        preferred = [skill for skill in job.get("skills", []) if not skill.get("required", True)]
        required_weight = sum(skill.get("weight", 1) for skill in required)
        preferred_weight = sum(skill.get("weight", 1) * 0.5 for skill in preferred)
        denominator = required_weight + preferred_weight
        required_have = [skill for skill in required if skill["name"].lower() in have]
        required_miss = [skill for skill in required if skill["name"].lower() not in have]
        preferred_have = [skill for skill in preferred if skill["name"].lower() in have]
        preferred_miss = [skill for skill in preferred if skill["name"].lower() not in have]
        numerator = sum(skill.get("weight", 1) for skill in required_have)
        numerator += sum(skill.get("weight", 1) * 0.5 for skill in preferred_have)
        skill_fit = numerator / denominator if denominator else 0.0
        experience = _experience_fit(resume_text, job)
        score = 100 * (0.70 * skill_fit + 0.20 * similarity + 0.10 * experience)
        matched_names = [skill["name"] for skill in required_have]
        missing_names = [skill["name"] for skill in sorted(required_miss, key=lambda item: -item.get("weight", 1))]
        preferred_matched = [skill["name"] for skill in preferred_have]
        preferred_missing = [skill["name"] for skill in preferred_miss]
        explanation = []
        if matched_names:
            explanation.append(f"Your resume shows {len(matched_names)} required skill(s): {', '.join(matched_names)}.")
        if missing_names:
            explanation.append(f"Build {', '.join(missing_names[:3])} to cover the highest-priority gaps.")
        if preferred_matched:
            explanation.append(f"Preferred skills you already have: {', '.join(preferred_matched)}.")
        results.append({
            "job_id": job["id"],
            "score": round(score, 1),
            "similarity": round(similarity, 4),
            "similarity_method": similarity_method,
            "matched": matched_names,
            "missing": missing_names,
            "preferred_matched": preferred_matched,
            "preferred_missing": preferred_missing,
            "score_components": {"skills": round(skill_fit * 100, 1), "semantic": round(similarity * 100, 1), "experience": round(experience * 100, 1)},
            "explanation": explanation,
        })
    results.sort(key=lambda result: (-result["score"], -result["similarity"]))
    return results
