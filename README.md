# Intelligent Tutoring System (ITS) - Substitution Method

An interactive web-based Intelligent Tutoring System designed to teach students how to solve systems of linear equations using the substitution method. The system leverages a **Flask** backend with a semantic **OWL Ontology** for domain reasoning and a **React** frontend for the interactive learning environment.

## 📋 Prerequisites

Ensure you have the following installed on your machine:
* **Python 3.8+**
* **Node.js & npm** (Node Package Manager)

---

## 🚀 Installation & Setup

### 1. Backend Setup (Flask)
The backend handles the ontology parsing and validation logic.

1.  **Navigate to the backend directory:**
    ```bash
    cd backend
    ```

2.  **Create a virtual environment (optional but recommended):**
    * *Windows:*
        ```bash
        python -m venv venv
        venv\Scripts\activate
        ```
    * *Mac/Linux:*
        ```bash
        python3 -m venv venv
        source venv/bin/activate
        ```

3.  **Install dependencies:**
    ```bash
    pip install -r requirements.txt
    ```
    *(Note: If `requirements.txt` is missing, run `pip install Flask Flask-CORS lxml`)*

4.  **Start the Flask server:**
    ```bash
    python app.py
    ```
    The backend API will run at `http://localhost:5000`.

### 2. Frontend Setup (React)
The frontend provides the interactive problem-solving interface.

1.  **Navigate to the project root (or frontend folder):**
    Open a new terminal window and run:
    ```bash
    cd substitution-its
    ```

2.  **Install Node dependencies:**
    ```bash
    npm install
    ```

3.  **Start the development server:**
    ```bash
    npm start
    ```
    The application will automatically open in your browser at `http://localhost:3000`.

---

## 📂 Project Structure

* **`backend/`**: Server-side logic.
    * `app.py`: Main API controller.
    * `ontology_parser.py`: Handles OWL file interactions and data extraction.
    * `error_detector.py`: Rule-based logic for identifying student errors.
    * `its_substitution.owl`: The domain ontology file.
* **`src/`**: Client-side React code.
    * `components/`: UI components (Solver, Chatbot, Tutorial steps).

---

## 🧪 Key Features to Test

* **Tutorial Mode:** A guided walkthrough of the substitution method.
* **Practice Mode:** Interactive problem solving with live feedback.
* **Intelligent Feedback:** Submit an incorrect step (e.g., a sign error) to see specific, ontology-driven error messages.
* **Dynamic Hints:** Request hints generated based on the current problem state.

---

## ⚠️ Troubleshooting

* **Ontology Error:** If the system cannot load problems, ensure `its_substitution.owl` is located inside the `backend/` directory.
* **Connection Refused:** Ensure the Flask server is running on port 5000 before starting the React frontend.
