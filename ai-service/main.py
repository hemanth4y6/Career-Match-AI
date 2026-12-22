import base64

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from app.matcher import extract_skills, match_jobs, semantic_model_status
from app.parser import extract_profile, extract_text
from app.skills import SOFT_SKILLS

app = FastAPI(title="CareerMatch AI service")


class ResumeIn(BaseModel):
    filename: str
    content_b64: str


class SkillW(BaseModel):
    name: str
    weight: int = 2
    required: bool = True


class JobIn(BaseModel):
    id: int
    title: str = ""
    description: str = ""
    experience_level: str = "Entry-level"
    skills: list[SkillW]


class MatchIn(BaseModel):
    user_skills: list[str]
    resume_text: str = ""
    jobs: list[JobIn]


@app.get("/health")
def health():
    return {"ok": True, "semantic_model": semantic_model_status()}


@app.post("/analyze-resume")
def analyze(body: ResumeIn):
    try:
        text = extract_text(body.filename, base64.b64decode(body.content_b64, validate=True))
    except ValueError as e:
        raise HTTPException(400, str(e))
    skills = extract_skills(text)
    return {"text": text, "skills": skills, "technical_skills": [skill for skill in skills if skill not in SOFT_SKILLS],
            "soft_skills": [skill for skill in skills if skill in SOFT_SKILLS], "profile": extract_profile(text)}


@app.post("/match")
def match(body: MatchIn):
    return match_jobs(body.user_skills, [j.model_dump() for j in body.jobs], body.resume_text)
