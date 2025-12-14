import React from 'react';
import './ProgressBar.css';

function ProgressBar({ progress, label, currentStep, totalSteps }) {
  return (
    <div className="progress-section">
      <div className="progress-label">
        <span>{label}</span>
        {currentStep !== undefined && totalSteps && (
          <span className="progress-step">{currentStep} of {totalSteps}</span>
        )}
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progress}%` }}></div>
      </div>
    </div>
  );
}

export default ProgressBar;
