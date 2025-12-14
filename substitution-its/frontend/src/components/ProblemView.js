import React, { useState, useEffect } from 'react';
import './ProblemView.css';

function ProblemView({ problem }) {
  const [selectedEquation, setSelectedEquation] = useState(null);

  useEffect(() => {
    if (problem && problem.equations) {
      setSelectedEquation(problem.equations[0]);
    }
  }, [problem]);

  if (!problem) {
    return <div className="problem-view loading">Loading problem...</div>;
  }

  return (
    <div className="problem-view">
      <div className="problem-card">
        <h2>Problem Statement</h2>
        <p className="problem-instructions">{problem.instructions}</p>

        <div className="equations-section">
          <h3>Solve the system of equations:</h3>
          <div className="equations-list">
            {problem.equations && problem.equations.map((eq, idx) => (
              <div 
                key={idx} 
                className={`equation-item ${selectedEquation?.id === eq.id ? 'selected' : ''}`}
                onClick={() => setSelectedEquation(eq)}
              >
                <span className="equation-label">{eq.label}</span>
                <span className="equation-text">{eq.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="selected-equation">
          {selectedEquation && (
            <>
              <h4>Selected: {selectedEquation.label}</h4>
              <div className="equation-display">
                {selectedEquation.text}
              </div>
            </>
          )}
        </div>

        <div className="problem-info">
          <div className="info-item">
            <span className="info-label">Difficulty</span>
            <span className="info-value difficulty-badge">{problem.difficulty}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Steps Required</span>
            <span className="info-value">{problem.steps_required}</span>
          </div>
        </div>

        <div className="tips-section">
          <h4>Tips for success</h4>
          <ul className="tips-list">
            <li>Pick the simpler equation to isolate first.</li>
            <li>Substitute carefully and keep parentheses intact.</li>
            <li>Combine like terms before solving.</li>
            <li>Verify the solution in both equations.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default ProblemView;
