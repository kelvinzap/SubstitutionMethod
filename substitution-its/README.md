# Substitution Method ITS

Intelligent Tutoring System (ITS) for teaching the substitution method for simultaneous linear equations. React frontend (practice + tutorial) talks to a Flask backend (problem generation, validation, hints). An OWL ontology (`its_substitution.owl`) can supply equations, steps, and hint text; if it is missing, the system falls back to bundled defaults.

## Contents
- What’s inside & architecture
- Setup (backend + frontend)
- How it works (data flow, validation, ontology)
- API reference
- Frontend flows
- Customization
- Troubleshooting & known behaviors

## Project Structure
```
substitution-its/
  backend/
    app.py              # Flask API (problems, validation, hints, tutorial)
    ontology_parser.py  # OWL loader for equations/steps/errors/hints
    error_detector.py   # Validation and feedback logic
    requirements.txt    # Python deps (Flask, flask-cors, dotenv)
  frontend/
    src/
      App.js            # Top-level views/state
      components/       # Navigation, Tutorial, Practice workspace, etc.
      App.css           # Global styling
    package.json        # React + axios + motion deps
  config.json           # Descriptive metadata (ports, theme, steps, errors)
  its_substitution.owl  # Ontology file (expected beside repo root)
```

## Setup
Prereqs: Python 3.8+, Node.js 14+, npm.

Backend
```bash
cd substitution-its/backend
python -m venv venv
venv\Scripts\activate       # or: source venv/bin/activate
pip install -r requirements.txt
python app.py               # runs on http://localhost:5000
```

Frontend
```bash
cd substitution-its/frontend
npm install
npm start                   # opens http://localhost:3000
```

Ensure `its_substitution.owl` sits at `substitution-its/its_substitution.owl` (backend looks at `../../its_substitution.owl` relative to `backend/`).

## How It Works (High Level)
- Frontend requests a problem → backend returns equations, difficulty, expected steps (if ontology provided).
- User solves step-by-step in Practice → each submission posts to `/api/validate-step` with context (problem, equations, prior answers).
- Backend validation:
  - If ontology parsed, expected expressions/hints come from it (prob1 only by default).
  - Otherwise uses hard-coded problem bank (`PROBLEMS`) and expected answers (`EXPECTED_ANSWERS`).
  - `ErrorDetector` normalizes equations (ignores spacing/order), checks isolation/substitution/arithmetic/back-substitution, and responds with hints/errors.
- Hints: `/api/hint/<step_type>` returns ontology-sourced hint if available, else fallback text.
- Tutorial: `/api/tutorial` serves a 6-step walkthrough; frontend also has a default tutorial if ontology data is absent.

## Data Flow
1. Frontend `/api/problem` → receives `{problem_id, equations, difficulty, steps_required, expected_steps?}`.
2. Practice input → frontend builds payload with step type, problem id, equations, inferred variable isolation/substitution context, and sends to `/api/validate-step`.
3. Backend validation → returns `{valid, feedback, next_step}` or `{valid:false, errors:[{type,message}], feedback}`.
4. Hints → `/api/hint/<step_type>`; Tutorial → `/api/tutorial`.

## Backend Details
- Problem bank: 6 problems across beginner/intermediate/advanced. `select_problem()` rotates deterministically; difficulty filter via query `?difficulty=beginner|intermediate|advanced`.
- Ontology (`ontology_parser.py`):
  - Extracts `prob1` equations/difficulty and individuals `step1..step6`.
  - Maps error individuals (e.g., `arithErr1`, `signErr1`, `wrongIsoErr1`, `wrongSubErr1`) to hint text via `feedbackText`.
  - Builds `expected_steps` for prob1 (isolated/substitution/simplified/solutions) from individual data properties like `equationText`.
  - If ontology missing/invalid, backend falls back to default problem/hints.
- Validation (`error_detector.py`):
  - Normalizes expressions (lowercase, whitespace-stripped, commutative-aware) to allow term reordering.
  - Isolation: enforces `var = expr`, correct variable, and matches expected options if provided.
  - Substitution: checks isolated expression appears correctly in substituted equation or matches expected options.
  - Simplification/Solving/Back-substitution: light checks plus expected-options matching.
  - If no specific error but mismatch with expected options, returns arithmetic_error.
- Mock routes: `/api/progress` and `/api/submit-solution` return placeholder stats/scores.

## API Reference
- `GET /api/problem[?difficulty=...]` → problem payload with equations, difficulty, steps_required=5, expected_steps (prob1 if ontology present).
- `POST /api/validate-step`
  - Body: `{ step_type, input: { problem_id, equations, ... } }`
  - Returns `{ valid, feedback, next_step }` or `{ valid:false, errors:[{type,message}], feedback }`.
- `GET /api/hint/<step_type>` → `{ hint, difficulty, source }` (ontology or fallback).
- `GET /api/tutorial` → 6-step tutorial content.
- `GET /api/progress` → mock progress stats.
- `POST /api/submit-solution` → mock scoring response.

## Frontend Flows
- Home: marketing hero + CTA to Tutorial/Practice.
- Tutorial: guided 6 steps with equations and key points; uses backend tutorial data if available, else local defaults.
- Practice: ProblemView (equations, difficulty, tips) + StepWorkspace (step-by-step input, validation, hints, show answer).
  - Difficulty controls: previous/next difficulty reload problem; problems rotate within each level.
  - Progress bar tracks steps; summary shows attempts, hints used, avg time.
  - Completion: advances to next problem (harder) until final bank, then restart option.

## Customization
- Add/modify problems: edit `PROBLEMS` and `EXPECTED_ANSWERS` in `backend/app.py` (include acceptable answer variants).
- Extend ontology: add equations/steps/error hints to `its_substitution.owl`; parser currently targets `prob1` individuals (`eq1_1`, `eq1_2`, `step1..step6`, error/hint individuals).
- Tune validation/hints: adjust `ErrorDetector` logic or errors map in `app.py` → `ontology_hint_lookup`.
- Change tutorial/practice copy: `frontend/src/components/TutorialView.js`, `StepWorkspace.js` fallback steps, `ProblemView.js`.
- Theming/layout: `frontend/src/App.css` and component CSS files.

## Troubleshooting
- Backend not responding: ensure venv active, deps installed, port 5000 free, `its_substitution.owl` path correct.
- Frontend can’t fetch: check backend is up and CORS (enabled by default via `flask_cors`), confirm ports 3000/5000.
- Validation feels strict: add more acceptable strings to `EXPECTED_ANSWERS` per problem/step or improve normalization rules.
- Ontology ignored: file missing/invalid or individuals not matching expected names; backend will silently fall back.

## Known Behaviors / Limitations
- Ontology-driven expectations currently wired to `prob1` naming; other problems use hard-coded expected answers.
- Validation is heuristic (string/commutative matching), not a symbolic math engine; unconventional but correct algebra might be marked incorrect unless whitelisted.
- `/api/progress` and `/api/submit-solution` responses are mock placeholders.

## License / Status
Academic project for an Intelligent Tutoring Systems course. Version 1.0.0 (December 2025).
