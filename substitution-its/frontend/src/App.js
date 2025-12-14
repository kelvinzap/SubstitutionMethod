import React, { useState, useEffect } from 'react';
import './App.css';
import ProblemView from './components/ProblemView';
import TutorialView from './components/TutorialView';
import StepWorkspace from './components/StepWorkspace';
import ProgressBar from './components/ProgressBar';
import Navigation from './components/Navigation';

function App() {
  const [currentView, setCurrentView] = useState('home');
  const [problem, setProblem] = useState(null);
  const [problemError, setProblemError] = useState(null);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [tutorialSteps, setTutorialSteps] = useState([]);
  const [tutorialError, setTutorialError] = useState(null);
  const [difficulty, setDifficulty] = useState('beginner');
  const [reduceMotion, setReduceMotion] = useState(false);

  const toggleReduceMotion = () => setReduceMotion(!reduceMotion);

  useEffect(() => {
    if (reduceMotion) {
      document.body.classList.add('reduce-motion');
    } else {
      document.body.classList.remove('reduce-motion');
    }
  }, [reduceMotion]);

  const difficultyOrder = ['beginner', 'intermediate', 'advanced'];

  const fetchProblem = async (difficultyOverride) => {
    try {
      setProblemError(null);
      const diff = difficultyOverride || difficulty;
      const response = await fetch(`http://localhost:5000/api/problem${diff ? `?difficulty=${diff}` : ''}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setProblem(data);
      setCurrentStep(0);
      setProgress(0);
    } catch (error) {
      setProblem(null);
      setProblemError('Could not connect to the server. Please ensure the backend is running and try again.');
    }
  };

  useEffect(() => {
    if (currentView === 'practice') {
      fetchProblem();
    }
  }, [currentView]);

  useEffect(() => {
    const fetchTutorial = async () => {
      try {
        setTutorialError(null);
        const response = await fetch('http://localhost:5000/api/tutorial');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        setTutorialSteps(data?.steps || []);
      } catch (error) {
        setTutorialSteps([]);
        setTutorialError('Failed to load tutorial data. Some features may be unavailable.');
      }
    };

    if (currentView === 'tutorial' || currentView === 'practice') {
      fetchTutorial();
    }
  }, [currentView]);

  const handleProgressUpdate = (step) => {
    setCurrentStep(step);
    const practiceCount = (tutorialSteps?.filter(s => (s.step_type || s.type || s.id) !== 'verification') || []).length || 5;
    const tutorialCount = tutorialSteps?.length || 6;
    const total = currentView === 'tutorial' ? tutorialCount : practiceCount;
    setProgress((step / total) * 100);
  };

  const practiceStepsCount = (tutorialSteps?.filter(s => (s.step_type || s.type || s.id) !== 'verification') || []).length || 5;

  const bumpDifficulty = () => {
    const idx = difficultyOrder.indexOf(difficulty);
    if (idx === -1 || idx === difficultyOrder.length - 1) return difficulty;
    const next = difficultyOrder[idx + 1];
    setDifficulty(next);
    return next;
  };

  const reduceDifficulty = () => {
    const idx = difficultyOrder.indexOf(difficulty);
    if (idx === -1 || idx === 0) return difficulty;
    const prev = difficultyOrder[idx - 1];
    setDifficulty(prev);
    return prev;
  };

  const handleNextProblem = (advanceDifficulty = false) => {
    const nextDiff = advanceDifficulty ? bumpDifficulty() : difficulty;
    fetchProblem(nextDiff);
  };

  const handlePreviousDifficulty = () => {
    const prevDiff = reduceDifficulty();
    fetchProblem(prevDiff);
  };

  const handleNextDifficulty = () => {
    const nextDiff = bumpDifficulty();
    fetchProblem(nextDiff);
  };

  return (
    <div className="app">
      <Navigation
        currentView={currentView}
        setCurrentView={setCurrentView}
        reduceMotion={reduceMotion}
        toggleReduceMotion={toggleReduceMotion}
      />
      
      {currentView === 'home' && (
        <HomeView 
          onStartTutorial={() => setCurrentView('tutorial')} 
          onStartPractice={() => setCurrentView('practice')} 
        />
      )}
      
      {currentView === 'tutorial' && (
        <div>
          <ProgressBar progress={progress} label="Tutorial Progress" />
          <TutorialView 
            steps={tutorialSteps}
            onComplete={() => setCurrentView('practice')} 
            onStepChange={handleProgressUpdate} 
          />
        </div>
      )}
      
      {currentView === 'practice' && (
        <div>
          <ProgressBar progress={progress} label="Problem Progress" currentStep={currentStep} totalSteps={practiceStepsCount} />
          <div className="practice-container">
            {problem ? (
              <>
                <ProblemView problem={problem} />
                <StepWorkspace 
                  problem={problem} 
                  steps={tutorialSteps} 
                  tutorialError={tutorialError}
                  currentDifficulty={difficulty}
                  onProgressUpdate={handleProgressUpdate} 
                  onCompleteProblem={() => handleNextProblem(false)}
                  onSkipProblem={() => handleNextProblem(false)}
                  onPreviousDifficulty={handlePreviousDifficulty}
                  onNextDifficulty={handleNextDifficulty}
                />
              </>
            ) : problemError ? (
              <div className="inline-card error-card">
                <h3>Unable to load problem</h3>
                <p>Error: {problemError}</p>
                <p>Ensure the backend is running at <code>http://localhost:5000</code> and try again.</p>
                <div style={{marginTop: 12}}>
                  <button className="btn btn-primary" onClick={() => setCurrentView('practice')}>Retry</button>
                </div>
              </div>
            ) : (
              <div className="inline-card">
                <h3>Loading problem...</h3>
                <p>If this message persists, the backend may not be reachable at <code>http://localhost:5000</code>.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function HomeView({ onStartTutorial, onStartPractice }) {
  return (
    <div className="home-view">
      <div className="home-content">
        <div className="hero">
          <p className="eyebrow">Intelligent tutoring system - substitution method</p>
          <h1 className="hero-title">An intelligent tutor for mastering simultaneous equations</h1>
          <p className="hero-subtitle">
            Walkthroughs, practice, and error-aware hints to keep you moving.
          </p>
          
          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon">//</div>
              <h3>Guided flow</h3>
              <p>Follow a crisp six-step path with callouts that explain the why behind each move.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">&lt;&gt;</div>
              <h3>Practice</h3>
              <p>Work through problems with feedbacks and focused hints when you veer off.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">**</div>
              <h3>Error intelligence</h3>
              <p>Common algebra slips--sign flips, missed isolation, shaky arithmetic--are caught and coached.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon">::</div>
              <h3>Progress pulse</h3>
              <p>Lightweight tracking keeps you aware of where you are and what's next.</p>
            </div>
          </div>
          
          <div className="cta-buttons">
            <button className="btn btn-primary" onClick={onStartTutorial}>
              Start the walkthrough
            </button>
            <button className="btn btn-secondary" onClick={onStartPractice}>
              Jump into practice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
