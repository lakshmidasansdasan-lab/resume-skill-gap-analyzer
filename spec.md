# Resume Skill Gap Analyzer

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Resume text input area (paste or type)
- Job description text input area
- Skill gap analysis engine (keyword/taxonomy-based)
- Results dashboard showing:
  - Matched skills (green)
  - Missing skills / gaps (red)
  - Partially matched skills (yellow)
  - Employability score (0-100%)
  - Recommended actions per missing skill
- Analysis history: store past analyses per session/user
- SDG badges (SDG 4, 8, 9) on the landing page
- Export/share analysis results

### Modify
N/A (new project)

### Remove
N/A

## Implementation Plan
1. Backend (Motoko):
   - Data types: AnalysisRecord { id, timestamp, resumeText, jobDescription, matchedSkills, missingSkills, score }
   - Functions: saveAnalysis, getAnalyses, deleteAnalysis
   - Skill taxonomy stored as static data on backend

2. Frontend:
   - Landing/hero page with SDG context and CTA
   - Two-panel input: Resume | Job Description
   - Analyze button triggers frontend skill-matching engine
   - Results view: score gauge, skills chips (matched/missing), recommendations list
   - History tab: saved past analyses
   - Responsive layout
