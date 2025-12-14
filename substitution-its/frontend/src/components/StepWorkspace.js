import React, { useState, useEffect, useMemo } from 'react';
import './StepWorkspace.css';

function StepWorkspace({ problem, steps, tutorialError, currentDifficulty, onProgressUpdate, onCompleteProblem, onPreviousDifficulty, onNextDifficulty }) {
  const fallbackSteps = useMemo(() => ([
    {
      id: 'isolation',
      step_type: 'isolation',
      title: 'Isolate a variable',
      description: 'From equation 2 (x - y = 1), isolate x',
      scaffold: 'x = y + 1'
    },
    {
      id: 'substitution',
      step_type: 'substitution',
      title: 'Substitute',
      description: 'Replace x in equation 1 with (y + 1)',
      scaffold: '2(y + 1) + 3y = 12'
    },
    {
      id: 'simplification',
      step_type: 'simplification',
      title: 'Expand and simplify',
      description: 'Expand and combine like terms',
      scaffold: '5y + 2 = 12'
    },
    {
      id: 'solving',
      step_type: 'solving',
      title: 'Solve for y',
      description: 'Solve the single variable equation',
      scaffold: 'y = 2'
    },
    {
      id: 'back_substitution',
      step_type: 'back_substitution',
      title: 'Find x',
      description: 'Use y = 2 to find x',
      scaffold: 'x = 3'
    }
  ]), []);

  const normalizedSteps = useMemo(() => {
    const base = (steps && steps.length) ? steps : fallbackSteps;
    const filtered = base.filter((s) => {
      const type = (s.step_type || s.type || s.id || '').toString();
      return type !== 'verification';
    });
    return filtered.map((s, idx) => ({
      id: s.id || s.type || `step-${idx + 1}`,
      step_type: s.step_type || s.type || s.id || `step-${idx + 1}`,
      title: s.title || s.type || `Step ${idx + 1}`,
      description: s.description || s.explanation || '',
      scaffold: s.solution || s.equation || ''
    }));
  }, [steps, fallbackSteps]);

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [attempts, setAttempts] = useState({});
  const [hintsUsed, setHintsUsed] = useState(0);
  const [durations, setDurations] = useState({});
  const [stepStartedAt, setStepStartedAt] = useState(Date.now());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validatedAnswers, setValidatedAnswers] = useState({});
  const [isComplete, setIsComplete] = useState(false);

  const currentStep = normalizedSteps[currentStepIndex];

  useEffect(() => {
    onProgressUpdate(currentStepIndex + 1);
    setStepStartedAt(Date.now());
  }, [currentStepIndex, onProgressUpdate]);

  useEffect(() => {
    setCurrentStepIndex(0);
    setUserAnswers({});
    setFeedback(null);
    setValidatedAnswers({});
    setIsComplete(false);
    setStepStartedAt(Date.now());
  }, [normalizedSteps.length]);

  useEffect(() => {
    setCurrentStepIndex(0);
    setUserAnswers({});
    setValidatedAnswers({});
    setFeedback(null);
    setAttempts({});
    setHintsUsed(0);
    setDurations({});
    setIsComplete(false);
    setStepStartedAt(Date.now());
  }, [problem?.problem_id, problem?.equations]);

  const getEquation = (index) => {
    if (!Array.isArray(problem?.equations)) return '';
    return problem.equations[index]?.text || '';
  };

  const eqTexts = Array.isArray(problem?.equations) ? problem.equations.map(e => e.text || '') : [];
  const usingDefaultTemplate = eqTexts.some(t => t.includes('2x + 3y = 12')) || eqTexts.some(t => t.includes('x - y = 1'));

  const buildPayload = (stepType, userAnswer) => {
    const isoAns = validatedAnswers['isolation'] || userAnswers['isolation'] || '';
    const subAns = validatedAnswers['substitution'] || userAnswers['substitution'] || '';
    const simpAns = validatedAnswers['simplification'] || userAnswers['simplification'] || '';
    const solveAns = validatedAnswers['solving'] || userAnswers['solving'] || '';
    const isoVarMatch = isoAns.match(/^\s*([a-zA-Z])\s*=/);
    const isoVar = isoVarMatch ? isoVarMatch[1] : 'x';
    const isoExpr = isoAns.includes('=') ? isoAns.split('=')[1].trim() : '';
    const ontologyExpected = problem?.expected_steps?.[stepType];
    const scaffoldExpected = (currentStep.scaffold || '').replace(/^target:\s*/i, '').trim();
    let expected = ontologyExpected || scaffoldExpected;

    // Base payload always includes problem context for backend to validate correctly
    const basePayload = {
      problem_id: problem?.problem_id || 'unknown',
      equations: problem?.equations || [],
      step_type: stepType
    };

    switch (stepType) {
      case 'isolation': {
        // Infer variable from user answer if present
        const userVarMatch = userAnswer.match(/^\s*([a-zA-Z])\s*=/);
        const userVar = userVarMatch ? userVarMatch[1] : isoVar || 'x';
        return { ...basePayload, equation: getEquation(1) || getEquation(0), variable: userVar, result: userAnswer };
      }
      case 'substitution': {
        if (isoExpr && isoVar && getEquation(0)) {
          const subbed = getEquation(0).replace(new RegExp(isoVar, 'g'), `(${isoExpr})`);
          expected = subbed || expected;
        }
        return { ...basePayload, original_equation: getEquation(0), isolated_var: isoVar || 'x', isolated_expr: isoAns || `${isoVar}=...`, result: userAnswer, expected };
      }
      case 'simplification': {
        if (!expected) expected = subAns;
        return { ...basePayload, expression: subAns || getEquation(0), result: userAnswer, expected };
      }
      case 'solving': {
        if (!expected) expected = simpAns || subAns;
        return { ...basePayload, expression: simpAns || subAns, result: userAnswer, expected };
      }
      case 'back_substitution': {
        if (!expected && isoExpr && solveAns) {
          expected = isoExpr.replace(/y/gi, solveAns.replace(/^[^=]*=/, '').trim() || solveAns);
        }
        return { ...basePayload, expression: isoAns || 'x = ...', substitution: solveAns || 'y = ...', result: userAnswer, expected };
      }
      case 'verification':
        return { ...basePayload, result: userAnswer, expected };
      default:
        return { ...basePayload, result: userAnswer, expected };
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setUserAnswers({
      ...userAnswers,
      [currentStep.id]: value
    });
  };

  const [hintLevel, setHintLevel] = useState(0);

  const handleSubmit = async () => {
    const userAnswer = userAnswers[currentStep.id] || '';
    if (!userAnswer.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please enter an answer.'
      });
      return;
    }

    setIsSubmitting(true);
    const payload = {
      step_type: currentStep.step_type,
      input: buildPayload(currentStep.step_type, userAnswer)
    };

    const start = Date.now();
    try {
      const response = await fetch('http://localhost:5000/api/validate-step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const attemptCount = (attempts[currentStep.id] || 0) + 1;
      setAttempts({ ...attempts, [currentStep.id]: attemptCount });

      if (data.valid) {
        const elapsedMs = Date.now() - stepStartedAt;
        setDurations({ ...durations, [currentStep.id]: elapsedMs });
        setValidatedAnswers({ ...validatedAnswers, [currentStep.id]: userAnswer });
        setHintLevel(0);

        setFeedback({
          type: 'success',
          message: data.feedback || 'Step validated. Keep going.'
        });

        setTimeout(() => {
          if (currentStepIndex < normalizedSteps.length - 1) {
            setCurrentStepIndex(currentStepIndex + 1);
            setFeedback(null);
          } else {
            setFeedback({
              type: 'success',
              message: 'All steps complete--system solved.'
            });
            setIsComplete(true);
          }
        }, 900);
      } else {
        const errMsg = data.errors && data.errors.length
          ? data.errors.map(e => `${e.type}: ${e.message}`).join(' | ')
          : (data.feedback || 'Not quite right. Check your algebra and try again.');
        setFeedback({
          type: 'error',
          message: errMsg
        });
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        message: 'Could not validate the step. Please check your connection and try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGetHint = async () => {
    setHintLevel(hintLevel + 1);
    const stepType = currentStep.step_type;
    const stepHints = {
      isolation: [
        'Your goal is to get one variable by itself on one side of the equation.',
        'Choose one of the equations and isolate either x or y.',
        `For example, in 'x - y = 1', you can isolate x to get 'x = y + 1'.`
      ],
      substitution: [
        'Now that you have an expression for one variable, substitute it into the *other* equation.',
        'Replace the variable in the other equation with the expression you just found.',
        `For example, if you have 'x = y + 1', substitute '(y + 1)' for every 'x' in the other equation.`
      ],
      simplification: [
        'Your goal is to combine like terms to simplify the equation.',
        'First, use the distributive property if there are any parentheses.',
        `For example, expand '2(y + 1)' to '2y + 2'. Then combine any terms with 'y'.`
      ],
      solving: [
        'Now you have a simple equation with one variable. Solve for it.',
        'Use inverse operations to get the variable by itself.',
        `For example, to solve '5y + 2 = 12', first subtract 2 from both sides, then divide by 5.`
      ],
      back_substitution: [
        'You have the value of one variable. Now, find the other.',
        'Substitute the value you just found back into the equation from the isolation step.',
        `For example, if you found 'y = 2' and you have 'x = y + 1', then 'x = 2 + 1'.`
      ]
    };

    const hints = stepHints[stepType] || [
      'Think about the overall goal of the substitution method.',
      'What is the next logical step to solve the system of equations?',
      'If you are stuck, try reviewing the tutorial.'
    ];

    if (hintLevel >= hints.length) {
      setFeedback({
        type: 'hint',
        message: `The answer is: ${getExpectedForStep()}`
      });
    } else {
      setFeedback({
        type: 'hint',
        message: hints[hintLevel]
      });
    }
    setHintsUsed(hintsUsed + 1);
  };

  const getExpectedForStep = () => {
    return (currentStep.scaffold || '').replace(/^target:\s*/i, '').trim();
  };

  const handleShowAnswer = () => {
    handleGetHint();
  };

  const totalAttempts = Object.values(attempts).reduce((sum, val) => sum + val, 0);
  const avgTimeMs = (() => {
    const entries = Object.values(durations);
    if (!entries.length) return 0;
    return Math.round(entries.reduce((a, b) => a + b, 0) / entries.length);
  })();

  const previousStep = normalizedSteps[currentStepIndex - 1];
  const previousAnswer = previousStep ? validatedAnswers[previousStep.id] : null;
  const startingEquation = problem?.equations?.[1]?.text || problem?.equations?.[0]?.text || '';
  const allEquations = Array.isArray(problem?.equations) ? problem.equations.map(e => e.text) : [];
  const backSubEquation = useMemo(() => {
    if (!Array.isArray(problem?.equations)) return '';
    return problem.equations[1]?.text || problem.equations[0]?.text || '';
  }, [problem]);
  const solvingStep = normalizedSteps.find((s) => s.step_type === 'solving');
  const backStep = normalizedSteps.find((s) => s.step_type === 'back_substitution');
  const solvedY = solvingStep ? validatedAnswers[solvingStep.id] : null;
  const solvedX = backStep ? validatedAnswers[backStep.id] : null;

  const handleSymbolClick = (symbol) => {
    setUserAnswers({
      ...userAnswers,
      [currentStep.id]: (userAnswers[currentStep.id] || '') + symbol
    });
  };

  return (
    <div className="step-workspace">
      <div className="step-card">
        <div className="step-header">
          <div className="step-number">
            {currentStepIndex + 1} / {normalizedSteps.length}
          </div>
          <h3>{currentStep.title}</h3>
          <div className="difficulty-badge">
            Practice mode - live validation
          </div>
        </div>

        <div className="step-content">
          <p className="step-description">{currentStep.description}</p>
          
          <div className="context-block">
            {previousAnswer ? (
              <>
                <div className="context-label">From previous step</div>
                <div className="context-value">{previousAnswer}</div>
              </>
            ) : (
              <>
                <div className="context-label">Starting point</div>
                <div className="context-value">{startingEquation || 'Use the given equations to begin.'}</div>
              </>
            )}
            {['substitution', 'simplification', 'solving', 'verification'].includes(currentStep.step_type) && allEquations.length > 0 && (
              <div className="context-equations">
                <div className="context-label">Original system</div>
                {allEquations.map((eq, idx) => (
                  <div key={idx} className="context-value">{eq}</div>
                ))}
              </div>
            )}
            {currentStep.step_type === 'back_substitution' && backSubEquation && (
              <div className="context-equations">
                <div className="context-label">Substitute into</div>
                <div className="context-value">{backSubEquation}</div>
              </div>
            )}
          </div>

          <div className="input-section">
            <label>Your answer</label>
            <input
              type="text"
              className="step-input"
              placeholder="Type your algebraic step..."
              value={userAnswers[currentStep.id] || ''}
              onChange={handleInputChange}
              onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
          <div className="symbol-buttons">
            <button onClick={() => handleSymbolClick('(')}>(</button>
            <button onClick={() => handleSymbolClick(')')}>)</button>
            <button onClick={() => handleSymbolClick('+')}>+</button>
            <button onClick={() => handleSymbolClick('-')}>-</button>
            <button onClick={() => handleSymbolClick('*')}>*</button>
            <button onClick={() => handleSymbolClick('/')}>/</button>
            <button onClick={() => handleSymbolClick('=')}>=</button>
          </div>

          {feedback && (
            <div className={`feedback feedback-${feedback.type}`}>
              <span className="feedback-icon">
                {feedback.type === 'success' && 'OK'}
                {feedback.type === 'error' && '!'}
                {feedback.type === 'hint' && 'H'}
              </span>
              <span className="feedback-text">{feedback.message}</span>
            </div>
          )}

          <div className="button-group">
            <button className="btn btn-primary" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? 'Checking...' : 'Check answer'}
            </button>
            <button className="btn btn-secondary" onClick={handleGetHint}>
              Hint
            </button>
            <button className="btn btn-secondary" onClick={handleGetHint}>
              Next Hint
            </button>
          </div>
        </div>

        {currentStepIndex === normalizedSteps.length - 1 && feedback?.type === 'success' && (
          <div className="completion-message">
            <h4>All done!</h4>
            <p>You've successfully worked through the substitution method.</p>
            <div className="completion-detail">
              <div className="context-label">Original system</div>
              {allEquations.map((eq, idx) => (
                <div key={idx} className="context-value">{eq}</div>
              ))}
              {(solvedX || solvedY) && (
                <div className="context-equations" style={{marginTop: '0.5rem'}}>
                  {solvedX && <div className="context-value">Your x: {solvedX}</div>}
                  {solvedY && <div className="context-value">Your y: {solvedY}</div>}
                </div>
              )}
              <div className="context-label" style={{marginTop: '0.6rem'}}>Verify both equations using your values above.</div>
            </div>
            {problem?.problem_id === 'prob6' ? (
              <>
                <div className="context-label" style={{marginTop: '0.8rem', color: '#0f172a', fontWeight: 700}}>
                  You're an expert at solving linear equations by substitution!
                </div>
                <button className="btn btn-primary" onClick={() => window.location.reload()}>
                  Restart
                </button>
              </>
            ) : (
              <button className="btn btn-primary" onClick={() => onCompleteProblem && onCompleteProblem()}>
                Next problem (harder)
              </button>
            )}
          </div>
        )}
      </div>

      <div className="step-summary">
        <h4>Steps overview</h4>
        <div className="summary-steps">
          {normalizedSteps.map((step, idx) => (
            <div 
              key={step.id} 
              className={`summary-step ${idx === currentStepIndex ? 'current' : ''} ${idx < currentStepIndex ? 'completed' : ''}`}
              onClick={() => idx <= currentStepIndex && setCurrentStepIndex(idx)}
              style={{ cursor: idx <= currentStepIndex ? 'pointer' : 'not-allowed', opacity: idx > currentStepIndex ? 0.5 : 1 }}
            >
              <div className="summary-step-number">{idx + 1}</div>
              <div className="summary-step-name">{step.title}</div>
            </div>
          ))}
        </div>

        <div className="stats-grid">
          <div className="stat-tile">
            <span className="stat-label">Attempts</span>
            <span className="stat-value">{totalAttempts}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Hints used</span>
            <span className="stat-value">{hintsUsed}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Avg time/step</span>
            <span className="stat-value">{avgTimeMs ? `${avgTimeMs} ms` : 'n/a'}</span>
          </div>
        </div>

        {tutorialError && (
          <div className="inline-warning">
            Tutorial data not loaded: {tutorialError}
          </div>
        )}
        <div className="button-group" style={{marginTop: '1rem'}}>
          <button 
            className="btn btn-secondary" 
            onClick={() => onPreviousDifficulty && onPreviousDifficulty()}
            disabled={currentDifficulty === 'beginner'}
          >
            ← Easier problem
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={() => onNextDifficulty && onNextDifficulty()}
            disabled={currentDifficulty === 'advanced'}
          >
            Harder problem →
          </button>
        </div>
      </div>
    </div>
  );
}

export default StepWorkspace;
