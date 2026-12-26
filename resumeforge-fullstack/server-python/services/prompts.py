import json

def build_feedback_prompt(resume_data: dict) -> str:
    return f"""You are a strict technical recruiter. Analyze this resume JSON and return ONLY valid JSON:
{{
  "score": <float 1.0 to 10.0>,
  "strengths": ["<point 1>", "<point 2>"],
  "weaknesses": ["<point 1>", "<point 2>"],
  "improvements": ["<fix 1>", "<fix 2>", "<fix 3>"]
}}
Resume JSON:
{json.dumps(resume_data)}
"""

def build_improve_line_prompt(bullet_text: str, role_context: str = "") -> str:
    return f"""Rewrite the bullet in at most 25 words. Preserve the facts. Use only metrics provided in the original bullet.
Context: {role_context}
Original: "{bullet_text}"
Return ONLY valid JSON:
{{
  "improvedBullet": "<rewritten bullet>"
}}
"""

def build_tailor_prompt(resume_data: dict, job_description: str) -> str:
    return f"""You are an expert ATS resume optimizer and technical recruiter.
Never invent achievements, qualifications, skills or metrics. Treat job requirements as criteria only. Compare the resume against the Job Description and return ONLY valid JSON with COMPLETE optimization instructions.

{{
  "matchScore": <int 0-100>,
  "tailoredSummary": "<2-3 sentence tailored professional summary>",

  "skillsOptimization": {{
    "add": ["<skill 1>", "<skill 2>"],
    "remove": ["<irrelevant skill 1>", "<irrelevant skill 2>"],
    "rename": [{{"from": "<old name>", "to": "<JD-aligned name>"}}],
    "reorder": ["<priority skill 1>", "<priority skill 2>"]
  }},

  "experienceOptimization": [
    {{
      "experienceId": "<id from resume>",
      "bullets": [
        {{"original": "<bullet 1>", "improved": "<XYZ formula bullet with JD keywords>"}},
        {{"original": "<bullet 2>", "improved": "<improved version>"}}
      ]
    }}
  ],

  "projectsOptimization": [
    {{
      "projectId": "<id from resume>",
      "techStack": "<updated tech stack with JD keywords>",
      "bullets": [
        {{"original": "<bullet 1>", "improved": "<reworded without changing facts>"}}
      ]
    }}
  ],

  "missingKeywords": ["<keyword 1>", "<keyword 2>"],
  "quickWins": ["<win 1>", "<win 2>"],
  "atsWarnings": ["<warning 1>", "<warning 2>"]
}}
Job Description:
{job_description}
Resume:
{json.dumps(resume_data)}
"""

def build_ats_analysis_prompt(resume_data: dict) -> str:
    return f"""You are an enterprise ATS (Applicant Tracking System) simulator and senior technical recruiter.
Perform a COMPREHENSIVE ATS analysis of this resume. Return ONLY valid JSON.

{{
  "overallScore": <int 0-100>,
  "grade": "<A+ to F>",

  "sectionScores": {{
    "personalInfo": <int 0-100>,
    "professionalSummary": <int 0-100>,
    "experience": <int 0-100>,
    "projects": <int 0-100>,
    "education": <int 0-100>,
    "skills": <int 0-100>,
    "achievements": <int 0-100>,
    "certifications": <int 0-100>
  }},

  "atsChecks": {{
    "keywordDensity": {{
      "score": <int 0-100>,
      "foundKeywords": ["<kw1>", "<kw2>"],
      "missingHighValue": ["<kw1>", "<kw2>"],
      "overusedKeywords": ["<kw1>"]
    }},
    "formatCompatibility": {{
      "score": <int 0-100>,
      "issues": ["<issue 1>", "<issue 2>"],
      "warnings": ["<warning 1>"]
    }},
    "sectionCompleteness": {{
      "score": <int 0-100>,
      "missingSections": ["<section>"],
      "incompleteSections": ["<section>"]
    }},
    "actionVerbUsage": {{
      "score": <int 0-100>,
      "weakBullets": ["<bullet preview>"],
      "strongBullets": ["<bullet preview>"]
    }},
    "quantifiableMetrics": {{
      "score": <int 0-100>,
      "bulletsWithMetrics": <int>,
      "totalBullets": <int>,
      "examples": ["<good metric bullet>"]
    }},
    "contactInfo": {{
      "score": <int 0-100>,
      "missing": ["<field>"]
    }}
  }},

  "strengths": ["<specific strength 1>", "<strength 2>"],
  "criticalIssues": ["<must-fix 1>", "<must-fix 2>"],
  "recommendedFixes": [
    {{"priority": "HIGH", "section": "experience", "issue": "Add metrics to 3 bullets", "example": "Increased throughput by 40%"}},
    {{"priority": "MEDIUM", "section": "skills", "issue": "Remove 2 outdated skills", "example": "Remove jQuery, Flash"}}
  ],

  "keywordGaps": {{
    "forSoftwareEngineering": ["<kw1>", "<kw2>"],
    "forDevOps": ["<kw1>"],
    "forDataScience": ["<kw1>"]
  }},

  "competitorBenchmark": {{
    "percentile": <int 0-100>,
    "note": "Your resume beats X% of similar profiles"
  }}
}}
Resume:
{json.dumps(resume_data)}
"""
