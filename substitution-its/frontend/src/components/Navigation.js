import React from 'react';
import './Navigation.css';

function Navigation({ currentView, setCurrentView, reduceMotion, toggleReduceMotion }) {
  return (
    <nav className="nav-bar">
      <button 
        className="nav-logo"
        onClick={() => setCurrentView('home')}
      >
        Substitution Studio
      </button>
      
      <div className="nav-buttons">
        <button 
          className={`nav-btn ${currentView === 'home' ? 'active' : ''}`}
          onClick={() => setCurrentView('home')}
        >
          Home
        </button>
        <button 
          className={`nav-btn ${currentView === 'tutorial' ? 'active' : ''}`}
          onClick={() => setCurrentView('tutorial')}
        >
          Tutorial
        </button>
        <button 
          className={`nav-btn ${currentView === 'practice' ? 'active' : ''}`}
          onClick={() => setCurrentView('practice')}
        >
          Practice
        </button>
        <button className="nav-btn" onClick={toggleReduceMotion}>
          Reduce Motion: {reduceMotion ? 'On' : 'Off'}
        </button>
      </div>
    </nav>
  );
}

export default Navigation;
