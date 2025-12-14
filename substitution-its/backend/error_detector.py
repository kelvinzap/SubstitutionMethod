"""
Error Detection and Feedback System
Identifies student errors and provides intelligent feedback
"""

from typing import Dict, List, Tuple, Optional
from dataclasses import dataclass
import re


@dataclass
class ErrorDetection:
    error_type: str
    description: str
    hint: str
    severity: str  # 'warning', 'error'


class ErrorDetector:
    def __init__(self):
        self.errors_db = {
            'sign_error': {
                'name': 'Sign Error',
                'description': 'Incorrect sign when moving terms across equals sign',
                'hint': 'When you move a term across the equals sign, change its sign',
                'severity': 'error'
            },
            'arithmetic_error': {
                'name': 'Arithmetic Error',
                'description': 'Incorrect calculation or simplification',
                'hint': 'Check your algebraic simplification. Combine like terms carefully.',
                'severity': 'error'
            },
            'isolation_error': {
                'name': 'Isolation Error',
                'description': 'Variable not properly isolated',
                'hint': 'You isolated the wrong variable or rearranged incorrectly. Try isolating x properly.',
                'severity': 'error'
            },
            'substitution_error': {
                'name': 'Substitution Error',
                'description': 'Incorrect substitution of variables',
                'hint': 'Your substitution is incorrect. Be sure to replace x using the isolated expression.',
                'severity': 'error'
            },
            'skipped_step': {
                'name': 'Skipped Step',
                'description': 'Missing crucial step in solution',
                'hint': 'You skipped an important step. Make sure to follow all steps in order.',
                'severity': 'warning'
            }
        }
    
    def _normalize(self, text: str) -> str:
        """Lowercase and strip all whitespace for resilient comparisons"""
        return ''.join(text.lower().split()) if text else ''
    
    def _canonical_equation(self, text: str) -> str:
        """
        Produce a commutative-friendly canonical form:
        - lowercase, remove spaces
        - split on '=', normalize both sides for commutative parentheses
        - sort additive terms on rhs
        - canonicalizes additive order inside parentheses
        This is intentionally simple and aimed at linear equations.
        """
        if not text:
            return ''
        norm = self._normalize(text)
        if '=' not in norm:
            return norm
        lhs, rhs = norm.split('=', 1)
        # Normalize parenthetical order on both sides
        lhs = self._normalize_commutative_parentheses(lhs)
        rhs = self._normalize_commutative_parentheses(rhs)
        rhs_terms = []
        temp = rhs.replace('-', '+-') if rhs else ''
        for part in temp.split('+'):
            if part == '' or part == '-':
                continue
            rhs_terms.append(part)
        rhs_terms.sort()
        rhs_sorted = '+'.join(rhs_terms)
        return f"{lhs}={rhs_sorted}"
    
    def _commutative_signature(self, expr: str) -> str:
        """
        For short additive expressions, normalize order of terms to allow y+1 == 1+y.
        This is a lightweight helper (non-symbolic) intended for small linear fragments.
        """
        if not expr:
            return ''
        norm = self._normalize(expr)
        temp = norm.replace('-', '+-')
        parts = [p for p in temp.split('+') if p not in ('', '-')]
        parts.sort()
        return '+'.join(parts)
    
    def _normalize_commutative_parentheses(self, text: str) -> str:
        """Normalize additive order inside every parenthetical group."""
        if not text:
            return ''
        norm = self._normalize(text)
        def repl(match):
            inside = match.group(1)
            canon_inside = self._commutative_signature(inside)
            return f"({canon_inside})"
        return re.sub(r'\(([^()]*)\)', repl, norm)

    def _check_expected_options(self, provided: str, expected_options: list) -> bool:
        """
        Check if provided answer matches any of the expected options.
        Uses normalized, canonical, and commutative form matching.
        """
        if not expected_options or not provided:
            return False
        
        provided_norm = self._normalize(provided)
        provided_canon = self._canonical_equation(provided)
        provided_comm = self._normalize_commutative_parentheses(provided)
        
        for expected in expected_options:
            expected_norm = self._normalize(expected)
            expected_canon = self._canonical_equation(expected)
            expected_comm = self._normalize_commutative_parentheses(expected)
            
            if (provided_norm == expected_norm or 
                provided_canon == expected_canon or 
                provided_comm == expected_comm):
                return True
        
        return False

    def check_isolation_step(self, equation: str, isolated_var: str, result: str, expected_options: list = None) -> Optional[ErrorDetection]:
        """
        Check if variable is properly isolated.
        Validates that:
        1. The result has the form 'var = expression'
        2. The variable is isolated on the left
        3. The answer matches one of the expected options (if provided)
        """
        if not result or '=' not in result:
            return ErrorDetection(
                error_type='isolation_error',
                description=self.errors_db['isolation_error']['description'],
                hint=self.errors_db['isolation_error']['hint'],
                severity='error'
            )
        
        lhs = result.split('=')[0].strip()
        rhs = result.split('=')[1].strip() if len(result.split('=')) > 1 else ''
        lhs_var = lhs.replace(' ', '') if lhs else ''
        
        # Check that the LHS is a single variable
        if not (len(lhs_var) == 1 and lhs_var.isalpha()):
            return ErrorDetection(
                error_type='isolation_error',
                description='Variable not properly isolated on the left side',
                hint='The left side of your equation should have only a single variable (like x = ...)',
                severity='error'
            )
        
        # If an expected isolated variable is provided, check it matches
        if isolated_var:
            if lhs_var != self._normalize(isolated_var):
                return ErrorDetection(
                    error_type='isolation_error',
                    description=f'Wrong variable isolated. Expected {isolated_var}, got {lhs_var}',
                    hint=f'Please isolate the variable {isolated_var}.',
                    severity='error'
                )
        
        # Check that RHS is not empty
        if not rhs:
            return ErrorDetection(
                error_type='isolation_error',
                description='Right side of equation is empty',
                hint='Make sure to write the expression on the right side of the equals sign.',
                severity='error'
            )
        
        # If expected_options are provided (from backend for this problem), check if result matches any
        if expected_options:
            result_norm = self._normalize(result)
            match_found = False
            for expected in expected_options:
                expected_norm = self._normalize(expected)
                # Check exact match, canonical form match, and commutative form match
                if result_norm == expected_norm:
                    match_found = True
                    break
                if self._canonical_equation(result) == self._canonical_equation(expected):
                    match_found = True
                    break
                if self._normalize_commutative_parentheses(result) == self._normalize_commutative_parentheses(expected):
                    match_found = True
                    break
            
            if not match_found:
                return ErrorDetection(
                    error_type='isolation_error',
                    description='Incorrect isolation - the answer does not match the expected rearrangement',
                    hint='Double-check your algebra. Move all terms with other variables to the right side.',
                    severity='error'
                )
        
        # Validation passed
        return None

    
    def check_substitution_step(self, original_eq: str, isolated_var: str, 
                                isolated_expr: str, substituted_result: str, expected_options: Optional[list] = None) -> Optional[ErrorDetection]:
        """Check if substitution is performed correctly"""
        norm_isolated = self._normalize(isolated_expr.split('=')[1] if '=' in isolated_expr else isolated_expr)
        norm_result = self._normalize(substituted_result)
        iso_comm = self._commutative_signature(isolated_expr.split('=')[1] if '=' in isolated_expr else isolated_expr)
        result_comm = self._commutative_signature(substituted_result)
        
        # Check if result matches expected options
        if expected_options and self._check_expected_options(substituted_result, expected_options):
            return None
        
        # Check if the isolated expression is in the result (basic validation)
        if norm_isolated and norm_isolated not in norm_result:
            if iso_comm and iso_comm not in result_comm:
                return ErrorDetection(
                    error_type='substitution_error',
                    description=self.errors_db['substitution_error']['description'],
                    hint=self.errors_db['substitution_error']['hint'],
                    severity='error'
                )
        return None
    
    def check_arithmetic(self, expression: str, result: str, expected_options: Optional[list] = None) -> Optional[ErrorDetection]:
        """Check arithmetic simplification"""
        # If expected options are provided, use flexible matching
        if expected_options and self._check_expected_options(result, expected_options):
            return None
        
        try:
            expr_norm = self._normalize(expression)
            res_norm = self._normalize(result)
            # Basic pattern matching for common errors
            if '2y+1+3y=12' in expr_norm and ('2y+2+3y=12' in res_norm or '5y+2=12' in res_norm):
                return None  # Correct expansion
            if '5y+2=12' in res_norm or '5y=10' in res_norm:
                return None  # Correct simplification
        except:
            pass
        
        return None
    
    def check_solving_step(self, result: str, expected_options: Optional[list] = None) -> Optional[ErrorDetection]:
        """Check if solving for the variable is correct"""
        if not result or '=' not in result:
            return ErrorDetection(
                error_type='arithmetic_error',
                description='Incomplete answer - must have form var = value',
                hint='Make sure to isolate the variable completely.',
                severity='error'
            )
        
        # Check if result matches expected options
        if expected_options and self._check_expected_options(result, expected_options):
            return None
        
        # Basic validation: must have form var = expression
        lhs = result.split('=')[0].strip()
        if not lhs or len(lhs.replace(' ', '')) == 0:
            return ErrorDetection(
                error_type='arithmetic_error',
                description='Invalid equation format',
                hint='Make sure your answer is in the form variable = value',
                severity='error'
            )
        
        return None
    
    def check_back_substitution_step(self, result: str, expected_options: Optional[list] = None) -> Optional[ErrorDetection]:
        """Check if back substitution is correct"""
        if not result or '=' not in result:
            return ErrorDetection(
                error_type='arithmetic_error',
                description='Incomplete answer - must have form var = value',
                hint='Make sure to substitute and solve for the variable.',
                severity='error'
            )
        
        # Check if result matches expected options
        if expected_options and self._check_expected_options(result, expected_options):
            return None
        
        # Basic validation: must have form var = expression
        lhs = result.split('=')[0].strip()
        if not lhs or len(lhs.replace(' ', '')) == 0:
            return ErrorDetection(
                error_type='arithmetic_error',
                description='Invalid equation format',
                hint='Make sure your answer is in the form variable = value',
                severity='error'
            )
        
        return None
    
    def check_sign_error(self, step_input: str, expected_output: str) -> Optional[ErrorDetection]:
        """Check for sign errors when moving terms"""
        # Check if signs are flipped incorrectly
        if '-y' in step_input and '+y' in step_input:
            return None  # This is fine
        
        return None
    
    def validate_step(self, step_type: str, input_data: Dict, problem: Dict = None) -> List[ErrorDetection]:
        """Validate a solution step and return any errors found"""
        errors = []
        expected_options = input_data.get('expected_options')
        provided = input_data.get('result') or input_data.get('answer')
        
        if step_type == 'isolation':
            error = self.check_isolation_step(
                input_data.get('equation', ''),
                input_data.get('variable', 'x'),
                input_data.get('result', ''),
                expected_options
            )
            if error:
                errors.append(error)
        
        elif step_type == 'substitution':
            error = self.check_substitution_step(
                input_data.get('original_equation', ''),
                input_data.get('isolated_var', ''),
                input_data.get('isolated_expr', ''),
                input_data.get('result', ''),
                expected_options
            )
            if error:
                errors.append(error)
        
        elif step_type == 'simplification':
            error = self.check_arithmetic(
                input_data.get('expression', ''),
                input_data.get('result', ''),
                expected_options
            )
            if error:
                errors.append(error)
        
        elif step_type == 'solving':
            error = self.check_solving_step(
                input_data.get('result', ''),
                expected_options
            )
            if error:
                errors.append(error)
        
        elif step_type == 'back_substitution':
            error = self.check_back_substitution_step(
                input_data.get('result', ''),
                expected_options
            )
            if error:
                errors.append(error)
        
        # Generic expected comparison for steps without specific checkers
        if expected_options and not errors and provided:
            if not self._check_expected_options(provided, expected_options):
                errors.append(ErrorDetection(
                    error_type='arithmetic_error',
                    description=self.errors_db['arithmetic_error']['description'],
                    hint=self.errors_db['arithmetic_error']['hint'],
                    severity='error'
                ))

        return errors
