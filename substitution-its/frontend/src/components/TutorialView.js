import React, { useState, useEffect, useMemo } from 'react';
import './TutorialView.css';

function TutorialView({ steps, onComplete, onStepChange }) {
  const defaultSteps = useMemo(() => ([
    {
      number: 1,
      title: 'Step 1: Isolate a variable',
      description: 'The substitution method starts by isolating one variable in terms of the other.',
      equations: [
        { original: 'Equation 2: x - y = 1', step: 'Add y to both sides' },
        { result: 'x = y + 1', explanation: 'Now x is expressed in terms of y' }
      ],
      keyPoint: 'Choose the simpler equation to isolate from--it usually has smaller coefficients.'
    },
    {
      number: 2,
      title: 'Step 2: Substitute into the other equation',
      description: 'Replace the isolated variable in the remaining equation.',
      equations: [
        { original: 'Equation 1: 2x + 3y = 12', step: 'Replace x with (y + 1)' },
        { result: '2(y + 1) + 3y = 12', explanation: 'Now we have only one variable' }
      ],
      keyPoint: 'Be careful to substitute the entire expression, using parentheses if needed.'
    },
    {
      number: 3,
      title: 'Step 3: Expand and simplify',
      description: 'Expand any products and combine like terms.',
      equations: [
        { original: '2(y + 1) + 3y = 12', step: 'Expand: 2y + 2 + 3y = 12' },
        { result: '5y + 2 = 12', explanation: 'Combined 2y and 3y to get 5y' }
      ],
      keyPoint: 'Careful expansion prevents arithmetic errors. Always combine like terms.'
    },
    {
      number: 4,
      title: 'Step 4: Solve for the variable',
      description: 'Now you have a single equation with one variable. Solve it.',
      equations: [
        { original: '5y + 2 = 12', step: 'Subtract 2: 5y = 10' },
        { result: 'y = 2', explanation: 'Divide by 5 to isolate y' }
      ],
      keyPoint: 'Use inverse operations: subtraction undoes addition, division undoes multiplication.'
    },
    {
      number: 5,
      title: 'Step 5: Back-substitute to find the other variable',
      description: 'Use the value you found to get the other variable.',
      equations: [
        { original: 'From Step 1: x = y + 1', step: 'Substitute y = 2' },
        { result: 'x = 2 + 1 = 3', explanation: 'We now have both x and y' }
      ],
      keyPoint: 'Back-substitution means substituting back into the equation from Step 1.'
    },
    {
      number: 6,
      title: 'Step 6: Verify your solution',
      description: 'Check that your solution works in both original equations.',
      equations: [
        { original: 'Equation 1: 2x + 3y = 12', step: '2(3) + 3(2) = 6 + 6 = 12' },
        { original: 'Equation 2: x - y = 1', step: '3 - 2 = 1', result: 'Both equations satisfied!' }
      ],
      keyPoint: 'Always verify! It catches errors and confirms your solution is correct.'
    }
  ]), []);

  const normalizedSteps = useMemo(() => {
    if (!steps || !steps.length) return defaultSteps;
    return steps.map((s, idx) => {
      const eqList = s.equations || [];
      const built = [];
      if (s.equation) built.push({ original: s.equation });
      if (s.substitution) built.push({ step: s.substitution });
      if (s.solution) built.push({ result: s.solution });
      const mergedEquations = eqList.length ? eqList : built;

      return {
        number: s.number || idx + 1,
        title: s.title || `Step ${idx + 1}`,
        description: s.description || s.explanation || '',
        equations: mergedEquations,
        keyPoint: s.keyPoint || s.description || ''
      };
    });
  }, [steps, defaultSteps]);

  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    onStepChange(currentStep + 1);
  }, [currentStep, onStepChange]);

  const handleNext = () => {
    if (currentStep < normalizedSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    onComplete();
  };

  const step = normalizedSteps[currentStep] || normalizedSteps[0];

  return (
    <div className="tutorial-view">
      <div className="tutorial-main">
        <div className="tutorial-card">
          <div className="tutorial-header">
            <div className="step-badge">{step.number} / {normalizedSteps.length}</div>
            <h2>{step.title}</h2>
            <p className="step-subtitle">{step.description}</p>
          </div>

          <div className="tutorial-content">
            <div className="equations-flow">
              {step.equations.map((eq, idx) => (
                <div key={idx} className="equation-step">
                  {eq.original && (
                    <div className="equation-box original">
                      <span className="equation-label">Start</span>
                      <div className="equation-text">{eq.original}</div>
                    </div>
                  )}
                  
                  {eq.step && (
                    <div className="operation">
                      <div className="operation-text">{eq.step}</div>
                      <div className="arrow">-&gt;</div>
                    </div>
                  )}
                  
                  {eq.result && (
                    <div className="equation-box result">
                      <span className="equation-label">Result</span>
                      <div className="equation-text">{eq.result}</div>
                    </div>
                  )}
                  
                  {eq.explanation && (
                    <p className="step-subtitle">{eq.explanation}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="key-point">
              <strong>Key takeaway:</strong> {step.keyPoint}
            </div>
          </div>

          <div className="tutorial-actions">
            <button className="btn btn-secondary" onClick={handlePrevious} disabled={currentStep === 0}>
              Previous
            </button>
            {currentStep < normalizedSteps.length - 1 ? (
              <button className="btn btn-primary" onClick={handleNext}>
                Next step
              </button>
            ) : (
              <button className="btn btn-primary" onClick={handleComplete}>
                Start practicing
              </button>
            )}
          </div>
        </div>

        <div className="tutorial-summary">
          <h3>Step stack</h3>
          <div className="summary-items">
            {normalizedSteps.map((s, idx) => (
              <div key={s.number || idx} className="summary-item">
                <span>{s.title}</span>
                {idx === currentStep ? <span className="dot" /> : <span className="dot" style={{opacity: 0.25}} />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TutorialView;
