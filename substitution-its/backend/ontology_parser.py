"""
Ontology Parser for ITS Substitution Method
Parses and extracts knowledge from the OWL ontology
"""

import xml.etree.ElementTree as ET
from typing import Dict, List, Any
from pathlib import Path


class OntologyParser:
    def __init__(self, owl_file_path: str):
        self.owl_file = owl_file_path
        self.namespace = {
            'owl': 'http://www.w3.org/2002/07/owl#',
            'rdf': 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
            'rdfs': 'http://www.w3.org/2000/01/rdf-schema#',
            'xsd': 'http://www.w3.org/2001/XMLSchema#'
        }
        self.tree = ET.parse(owl_file_path)
        self.root = self.tree.getroot()
        
    def parse_classes(self) -> Dict[str, str]:
        """Extract all classes from ontology"""
        classes = {}
        for decl in self.root.findall('.//owl:Declaration/owl:Class', self.namespace):
            iri = decl.get('{http://www.w3.org/1999/02/22-rdf-syntax-ns#}about') or decl.get('IRI')
            if iri:
                class_name = iri.split('#')[-1]
                classes[class_name] = iri
        return classes
    
    def parse_individuals(self) -> Dict[str, Dict[str, Any]]:
        """Extract all named individuals and their properties"""
        individuals = {}
        
        for decl in self.root.findall('.//owl:Declaration/owl:NamedIndividual', self.namespace):
            iri = decl.get('{http://www.w3.org/1999/02/22-rdf-syntax-ns#}about') or decl.get('IRI')
            if iri:
                individual_name = iri.split('#')[-1]
                individuals[individual_name] = {
                    'iri': iri,
                    'classes': [],
                    'properties': {},
                    'data_properties': {}
                }
        
        # Extract class assertions
        for assertion in self.root.findall('.//owl:ClassAssertion', self.namespace):
            cls = assertion.find('.//owl:Class', self.namespace)
            individual = assertion.find('.//owl:NamedIndividual', self.namespace)
            
            if cls is not None and individual is not None:
                class_iri = cls.get('IRI')
                ind_iri = individual.get('IRI')
                
                if class_iri and ind_iri:
                    class_name = class_iri.split('#')[-1]
                    ind_name = ind_iri.split('#')[-1]
                    
                    if ind_name in individuals:
                        individuals[ind_name]['classes'].append(class_name)
        
        # Extract data properties
        for assertion in self.root.findall('.//owl:DataPropertyAssertion', self.namespace):
            prop = assertion.find('.//owl:DataProperty', self.namespace)
            individual = assertion.find('.//owl:NamedIndividual', self.namespace)
            literal = assertion.find('.//owl:Literal', self.namespace)
            
            if prop is not None and individual is not None and literal is not None:
                prop_name = prop.get('IRI', '').split('#')[-1]
                ind_name = individual.get('IRI', '').split('#')[-1]
                value = literal.text
                
                if ind_name in individuals:
                    individuals[ind_name]['data_properties'][prop_name] = value
        
        return individuals
    
    def get_solution_steps(self) -> List[Dict[str, Any]]:
        """Extract solution steps in order"""
        steps = []
        individuals = self.parse_individuals()
        
        step_names = [f'step{i}' for i in range(1, 7)]
        
        for step_name in step_names:
            if step_name in individuals:
                step = individuals[step_name]
                steps.append({
                    'name': step_name,
                    'classes': step['classes'],
                    'properties': step['data_properties']
                })
        
        return steps
    
    def get_errors_and_hints(self) -> Dict[str, Dict[str, Any]]:
        """Extract error types and associated hints"""
        individuals = self.parse_individuals()
        errors_hints = {}
        
        # Map error individuals to hint individuals
        error_hint_map = {
            'arithErr1': 'hintArith1',
            'signErr1': 'hintSign1',
            'wrongIsoErr1': 'hintIso1',
            'wrongSubErr1': 'hintSub1'
        }
        
        for error_key, hint_key in error_hint_map.items():
            if error_key in individuals and hint_key in individuals:
                errors_hints[error_key] = {
                    'error_type': individuals[error_key]['classes'][0] if individuals[error_key]['classes'] else 'Error',
                    'hint_text': individuals[hint_key]['data_properties'].get('feedbackText', ''),
                    'hint_key': hint_key
                }
        
        return errors_hints
    
    def get_problem_info(self) -> Dict[str, Any]:
        """Extract problem information"""
        individuals = self.parse_individuals()
        
        if 'prob1' not in individuals:
            return {}
        
        prob = individuals['prob1']
        
        equations = {}
        eq_individuals = ['eq1_1', 'eq1_2']
        
        for eq_key in eq_individuals:
            if eq_key in individuals:
                equations[eq_key] = individuals[eq_key]['data_properties'].get('equationText', '')
        
        return {
            'problem_id': 'prob1',
            'difficulty': individuals['prob1']['data_properties'].get('difficultyLevel', 'easy'),
            'equations': equations,
            'system_id': 'sys1'
        }
