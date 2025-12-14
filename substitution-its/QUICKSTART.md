# Quick Start Guide

## TL;DR Setup

### Option 1: Windows

```batch
# Backend
cd substitution-its\backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py

# Frontend (in another terminal)
cd substitution-its\frontend
npm install
npm start
```

### Option 2: macOS/Linux

```bash
# Backend
cd substitution-its/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py

# Frontend (in another terminal)
cd substitution-its/frontend
npm install
npm start
```

## What You'll See

1. **Home Page** → Beautiful landing with features overview
2. **Tutorial** → Step-by-step learning with animations
3. **Practice** → Interactive problem solving with feedback

## Key Features

✨ **Interactive Tutorial** - 6 clear steps with visual explanations
📝 **Practice Problems** - Real-time feedback and hints
💡 **Smart Errors** - Detects and explains common mistakes
📊 **Progress Tracking** - See your learning journey
🎨 **Beautiful Design** - Modern UI with smooth animations

## File Structure Created

```
substitution-its/
├── backend/
│   ├── app.py (Flask API - handles all requests)
│   ├── ontology_parser.py (Reads OWL ontology)
│   ├── error_detector.py (Validates answers)
│   └── requirements.txt (Python packages)
├── frontend/
│   ├── src/
│   │   ├── App.js (Main app component)
│   │   ├── App.css (All styling)
│   │   └── components/ (Tutorial, Practice, Problem views)
│   ├── public/index.html
│   └── package.json (React packages)
└── README.md (Full documentation)
```

## Common Issues & Solutions

**Port 5000 already in use?**

```bash
# Change port in app.py line: app.run(debug=True, port=5001)
```

**npm command not found?**

- Install Node.js from nodejs.org

**Python not found?**

- Install Python 3.8+ from python.org

**CORS errors in browser?**

- Backend CORS is pre-configured, should work out of box

## Next Steps

1. ✅ Install backend dependencies
2. ✅ Install frontend dependencies
3. ✅ Start both servers
4. ✅ Open http://localhost:3000
5. 🎉 Click "Start Tutorial" to begin!

## Customization Ideas

- Change colors in `frontend/src/App.css` (look for `:root` section)
- Add more problems in `backend/app.py`
- Modify equation steps in `StepWorkspace.js`
- Adjust tutorial content in `TutorialView.js`

---

**Happy Learning! 🧮**
