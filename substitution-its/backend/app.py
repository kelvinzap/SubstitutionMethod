"""
Main Flask API for the ITS
Handles problem generation, step validation, and feedback
"""

import pkgutil
import random
from flask import Flask, jsonify, request
from flask_cors import CORS
from ontology_parser import OntologyParser
from error_detector import ErrorDetector

# Patch pkgutil for compatibility with newer Python versions
if not hasattr(pkgutil, 'get_loader'):
    pkgutil.get_loader = lambda x: None

app = Flask(__name__)
CORS(app)

# Initialize parsers
ontology_path = '../../its_substitution.owl'
try:
    parser = OntologyParser(ontology_path)
    problem_info = parser.get_problem_info()
    steps_info = parser.get_solution_steps()
    errors_hints = parser.get_errors_and_hints()
    ontology_individuals = parser.parse_individuals()
except Exception:
    problem_info = {
        'equations': {
            'eq1_1': '2x + 3y = 12',
            'eq1_2': 'x - y = 1'
        }
    }
    steps_info = []
    errors_hints = {}
    ontology_individuals = {}

error_detector = ErrorDetector()

# Build hint lookup from ontology (class name -> hint text)
ontology_hint_lookup = {}
for _, data in errors_hints.items():
    error_type = data.get('error_type')
    hint_text = data.get('hint_text')
    if error_type and hint_text:
        ontology_hint_lookup[error_type] = hint_text

# Expected step expressions from ontology (per problem if available)
def get_equation_text(name: str) -> str:
    return ontology_individuals.get(name, {}).get('data_properties', {}).get('equationText', '') if ontology_individuals else ''

def build_expected_steps(problem_id: str):
    # prob1 -> eq1, prob2 -> eq2, etc.
    suffix = problem_id.replace('prob', 'eq')
    return {
        'isolation': get_equation_text(f'{suffix}_isolated'),
        'substitution': get_equation_text(f'{suffix}_single1'),
        'simplification': get_equation_text(f'{suffix}_simplified1'),
        'solving': get_equation_text(f'{suffix}_y_value'),
        'back_substitution': get_equation_text(f'{suffix}_x_value'),
    }

# Problem bank by difficulty
PROBLEMS = [
    {
        'problem_id': 'prob1',
        'difficulty': 'beginner',
        'equations': [
            {'id': 'eq1', 'text': '2x + 3y = 12', 'label': 'Equation 1'},
            {'id': 'eq2', 'text': 'x - y = 1', 'label': 'Equation 2'}
        ]
    },
    {
        'problem_id': 'prob2',
        'difficulty': 'beginner',
        'equations': [
            {'id': 'eq1', 'text': '3x + 2y = 16', 'label': 'Equation 1'},
            {'id': 'eq2', 'text': 'x - y = 2', 'label': 'Equation 2'}
        ]
    },
    {
        'problem_id': 'prob3',
        'difficulty': 'intermediate',
        'equations': [
            {'id': 'eq1', 'text': '4x - y = 7', 'label': 'Equation 1'},
            {'id': 'eq2', 'text': 'x + 2y = 5', 'label': 'Equation 2'}
        ]
    },
    {
        'problem_id': 'prob4',
        'difficulty': 'intermediate',
        'equations': [
            {'id': 'eq1', 'text': '5x + 3y = 4', 'label': 'Equation 1'},
            {'id': 'eq2', 'text': 'x - 2y = 10', 'label': 'Equation 2'}
        ]
    },
    {
        'problem_id': 'prob5',
        'difficulty': 'advanced',
        'equations': [
            {'id': 'eq1', 'text': '7x - 4y = 18', 'label': 'Equation 1'},
            {'id': 'eq2', 'text': '2x + 5y = -1', 'label': 'Equation 2'}
        ]
    },
    {
        'problem_id': 'prob6',
        'difficulty': 'advanced',
        'equations': [
            {'id': 'eq1', 'text': '6x + 7y = 29', 'label': 'Equation 1'},
            {'id': 'eq2', 'text': '3x - 2y = 4', 'label': 'Equation 2'}
        ]
    }
]


def select_problem(difficulty=None):
    # Rotate through all problems deterministically; if a difficulty is requested, pick the next in that subset
    candidates = [p for p in PROBLEMS if (difficulty is None or difficulty == '' or p['difficulty'] == difficulty)]
    if not candidates:
        candidates = PROBLEMS
    if not hasattr(select_problem, 'idx'):
        select_problem.idx = 0
    choice = candidates[select_problem.idx % len(candidates)]
    select_problem.idx += 1
    return choice


# Expected answers for each problem (for validation)
EXPECTED_ANSWERS = {
    'prob1': {  # 2x + 3y = 12, x - y = 1
        'isolation': ['x = y + 1', 'x=y+1'],
        'substitution': ['2(y + 1) + 3y = 12', '2(y+1)+3y=12', '2y + 2 + 3y = 12', '2y+2+3y=12'],
        'simplification': ['5y + 2 = 12', '5y+2=12'],
        'solving': ['y = 2', 'y=2'],
        'back_substitution': ['x = 3', 'x=3'],
    },
    'prob2': {  # 3x + 2y = 16, x - y = 2
        'isolation': ['x = y + 2', 'x=y+2'],
        'substitution': ['3(y + 2) + 2y = 16', '3(y+2)+2y=16', '3y + 6 + 2y = 16', '3y+6+2y=16'],
        'simplification': ['5y + 6 = 16', '5y+6=16'],
        'solving': ['y = 2', 'y=2'],
        'back_substitution': ['x = 4', 'x=4'],
    },
    'prob3': {  # 4x - y = 7, x + 2y = 5
        'isolation': ['x = 5 - 2y', 'x=5-2y', 'x=-2y+5', 'x=-2y + 5'],
        'substitution': ['4(5 - 2y) - y = 7', '4(5-2y)-y=7', '20 - 8y - y = 7', '20-8y-y=7'],
        'simplification': ['20 - 9y = 7', '20-9y=7'],
        'solving': ['y = 13/9', 'y=13/9'],
        'back_substitution': ['x = 19/9', 'x=19/9'],
    }, 
    'prob4': {  # 5x + 3y = 4, x - 2y = 10
        'isolation': ['x = 10 + 2y', 'x=10+2y', 'x = 2y + 10', 'x=2y+10'],
        'substitution': ['5(10 + 2y) + 3y = 4', '5(10+2y)+3y=4', '50 + 10y + 3y = 4', '50+10y+3y=4'],
        'simplification': ['50 + 13y = 4', '50+13y=4'],
        'solving': ['y = -46/13', 'y=-46/13'],
        'back_substitution': ['x = 38/13', 'x=38/13'],
    },
    'prob5': {  # 7x - 4y = 18, 2x + 5y = -1
        'isolation': ['x = (-1 - 5y) / 2', 'x=(-1-5y)/2', 'x = -(1 + 5y) / 2', 'x = (-5y - 1) / 2'],
        'substitution': ['7((-1 - 5y) / 2) - 4y = 18', '7((-1-5y)/2)-4y=18', '(-7 - 35y) / 2 - 4y = 18'],
        'simplification': ['(-7 - 35y - 8y) / 2 = 18', '(-7 - 43y) / 2 = 18'],
        'solving': ['y = -43/43', 'y=-1'],
        'back_substitution': ['x = 2', 'x=2'],
    },
    'prob6': {  # 6x + 7y = 29, 3x - 2y = 4
        'isolation': ['x = (4 + 2y) / 3', 'x=(4+2y)/3', 'x = (2y + 4) / 3', 'x=(2y+4)/3'],
        'substitution': ['6((4 + 2y) / 3) + 7y = 29', '6((4+2y)/3)+7y=29', '2(4 + 2y) + 7y = 29', '2(4+2y)+7y=29'],
        'simplification': ['8 + 4y + 7y = 29', '8+4y+7y=29'],
        'solving': ['y = 21/11', 'y=21/11'],
        'back_substitution': ['x = 86/33', 'x=86/33'],
    }
}


# Problem Generation
@app.route('/api/problem', methods=['GET'])
def get_problem():
    """Get a substitution method problem"""
    requested_difficulty = request.args.get('difficulty')
    problem_choice = select_problem(requested_difficulty)
    
    # Override with ontology equations if available
    suffix = problem_choice['problem_id'].replace('prob', 'eq')
    eq1 = problem_info.get('equations', {}).get(f'{suffix}_1') if problem_choice['problem_id'] == 'prob1' else None
    eq2 = problem_info.get('equations', {}).get(f'{suffix}_2') if problem_choice['problem_id'] == 'prob1' else None
    if eq1 and eq2 and problem_choice['problem_id'] == 'prob1':
        problem_choice['equations'] = [
            {'id': 'eq1', 'text': eq1, 'label': 'Equation 1'},
            {'id': 'eq2', 'text': eq2, 'label': 'Equation 2'}
        ]
        # pull difficulty if available
        prob_diff = problem_info.get('difficulty', '')
        if prob_diff:
            problem_choice['difficulty'] = prob_diff
    
    expected_steps = build_expected_steps(problem_choice['problem_id']) if problem_choice['problem_id'] == 'prob1' else {}
    return jsonify({
        'problem_id': problem_choice['problem_id'],
        'equations': problem_choice['equations'],
        'difficulty': problem_choice['difficulty'],
        'instructions': 'Solve this system of equations using the substitution method.',
        'steps_required': 5,
        'expected_steps': expected_steps
    })


# Step Validation
@app.route('/api/validate-step', methods=['POST'])
def validate_step():
    """Validate a solution step"""
    data = request.json
    payload = data.get('input', {})
    step_type = payload.get('step_type') or data.get('step_type')
    problem_id = payload.get('problem_id')
    equations = payload.get('equations', [])
    
    # Get the problem if problem_id is provided
    problem = None
    if problem_id:
        problem = next((p for p in PROBLEMS if p['problem_id'] == problem_id), None)
    
    # If we have a problem, extract equations for context-aware validation
    if problem and not equations:
        equations = problem.get('equations', [])
    
    # Add expected answer for this step if available
    if problem_id and step_type in EXPECTED_ANSWERS.get(problem_id, {}):
        # For isolation, provide list of acceptable answers
        payload['expected_options'] = EXPECTED_ANSWERS[problem_id][step_type]
    
    errors = error_detector.validate_step(step_type, payload, problem=problem)
    
    if errors:
        return jsonify({
            'valid': False,
            'errors': [{'type': e.error_type, 'message': e.hint} for e in errors],
            'feedback': errors[0].hint if errors else ''
        })
    
    return jsonify({
        'valid': True,
        'feedback': 'Correct! Well done.',
        'next_step': get_next_step(step_type)
    })


# Hints
@app.route('/api/hint/<step_type>', methods=['GET'])
def get_hint(step_type):
    """Get hint for a specific step type using ontology-driven mapping"""
    step_error_map = {
        'isolation': 'IsolationError',
        'substitution': 'SubstitutionError',
        'simplification': 'ArithmeticError',
        'solving': 'ArithmeticError',
        'back_substitution': 'BackSubstitutionOperation',
        'verification': 'CheckingOperation'
    }
    
    error_class = step_error_map.get(step_type)
    hint_text = ontology_hint_lookup.get(error_class)
    
    fallback_hints = {
        'isolation': 'Start by isolating one variable. Choose the simpler equation (x - y = 1). Rearrange to get x = y + 1.',
        'substitution': 'Substitute the isolated variable into the other equation. Replace x with (y + 1) in 2x + 3y = 12.',
        'simplification': 'Expand 2(y + 1) + 3y = 12 to get 2y + 2 + 3y = 12. Combine like terms: 5y + 2 = 12.',
        'solving': 'Subtract 2 from both sides: 5y = 10. Divide by 5: y = 2.',
        'back_substitution': 'Use y = 2 in the isolated equation x = y + 1. Then compute x.',
        'verification': 'Check both equations by substituting your x and y results.'
    }
    
    return jsonify({
        'hint': hint_text or fallback_hints.get(step_type, 'Keep trying!'),
        'difficulty': 'intermediate',
        'source': 'ontology' if hint_text else 'fallback'
    })


# Tutorial/Demonstration
@app.route('/api/tutorial', methods=['GET'])
def get_tutorial():
    """Get complete tutorial with all steps"""
    tutorial = {
        'title': 'Solving Simultaneous Equations by Substitution',
        'description': 'Learn how to solve a system of linear equations using the substitution method.',
        'steps': [
            {
                'number': 1,
                'type': 'isolation',
                'title': 'Step 1: Isolate a Variable',
                'description': 'Choose the simpler equation and isolate one variable.',
                'equation': 'x - y = 1',
                'solution': 'x = y + 1',
                'explanation': 'We chose equation 2 because it has simpler coefficients. Adding y to both sides gives us x in terms of y.'
            },
            {
                'number': 2,
                'type': 'substitution',
                'title': 'Step 2: Substitute',
                'description': 'Replace the isolated variable in the other equation.',
                'equation': '2x + 3y = 12',
                'substitution': 'x = y + 1',
                'solution': '2(y + 1) + 3y = 12',
                'explanation': 'We substitute our expression for x into the first equation.'
            },
            {
                'number': 3,
                'type': 'simplification',
                'title': 'Step 3: Simplify',
                'description': 'Expand and combine like terms.',
                'equation': '2(y + 1) + 3y = 12',
                'solution': '5y + 2 = 12',
                'explanation': 'Expand the brackets: 2y + 2 + 3y = 12, then combine: 5y + 2 = 12'
            },
            {
                'number': 4,
                'type': 'solving',
                'title': 'Step 4: Solve',
                'description': 'Isolate and solve for the remaining variable.',
                'equation': '5y + 2 = 12',
                'solution': 'y = 2',
                'explanation': 'Subtract 2: 5y = 10. Divide by 5: y = 2'
            },
            {
                'number': 5,
                'type': 'back_substitution',
                'title': 'Step 5: Back Substitute',
                'description': 'Use the found value to get the other variable.',
                'equation': 'x = y + 1, where y = 2',
                'solution': 'x = 3',
                'explanation': 'Substitute y = 2 back into x = y + 1 to get x = 3'
            },
            {
                'number': 6,
                'type': 'verification',
                'title': 'Step 6: Verify',
                'description': 'Check that the solution satisfies both equations.',
                'check_eq1': '2(3) + 3(2) = 6 + 6 = 12',
                'check_eq2': '3 - 2 = 1',
                'explanation': 'Both equations are satisfied, so our solution is correct!'
            }
        ]
    }
    
    return jsonify(tutorial)


# Progress Tracking
@app.route('/api/progress', methods=['GET'])
def get_progress():
    """Get student progress"""
    return jsonify({
        'current_step': 1,
        'completed_steps': 0,
        'total_steps': 6,
        'errors_made': 0,
        'hints_used': 0,
        'accuracy': 100
    })


@app.route('/api/submit-solution', methods=['POST'])
def submit_solution():
    """Submit complete solution for evaluation"""
    data = request.json
    solution_steps = data.get('steps', [])
    
    return jsonify({
        'correct': True,
        'score': 95,
        'feedback': 'Excellent work! You solved the system correctly with minimal errors.',
        'time_taken': '5 minutes 30 seconds',
        'congratulations': True
    })


def get_next_step(current_step_type: str) -> str:
    """Get the next step type"""
    step_sequence = ['isolation', 'substitution', 'simplification', 'solving', 'back_substitution', 'verification']
    try:
        current_index = step_sequence.index(current_step_type)
        if current_index < len(step_sequence) - 1:
            return step_sequence[current_index + 1]
    except ValueError:
        pass
    return 'verification'


if __name__ == '__main__':
    app.run(debug=True, port=5000)
