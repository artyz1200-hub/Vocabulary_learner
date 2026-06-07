# Vocabulary Learner 📘

An interactive Python application that extracts useful vocabulary from English texts, filters words by CEFR levels, retrieves definitions, and automates flashcard creation for Anki.

📄 **[Read Full Project Report](./REPORT.pdf)**

---

## 🚀 Key Features
* **Linguistic Pipeline:** Tokenizes and lemmatizes text using **spaCy** (with a custom rule-based fallback mode if spaCy is unavailable).
* **CEFR Filtering:** Automatically filters extracted vocabulary against a 10,000+ word dataset (A1-C2 levels).
* **Smart Definitions:** Integrates **WordNet (NLTK)** and a local Webster JSON dictionary backup to retrieve concise meanings.
* **Thematic Categorization:** Groups words into semantic topics using **Empath lexical categories** and a simplified Porter Stemmer algorithm for sub-word matching.
* **Anki Export:** Generates clean CSV files formatted for instant import into Anki for spaced repetition learning.
* **Modern UI:** Built completely with **Streamlit** for a smooth user experience.

---

## 📦 Project Structure
```text
FINAL_PROJECT/
├── data/                 # Datasets (CEFR lists, Empath categories, local dictionary)
├── src/                  # Core application logic
│   ├── analyzer.py       # Main text processing pipeline
│   ├── app.py            # Streamlit web interface
│   └── ...               # Helper modules (cefr, meaning, anki_export, etc.)
└── requirements.txt      # Project dependencies
```

## 🛠️ Quick Start

### Prerequisites
* **Python 3.12** is required.

### 1. Setup Virtual Environment

```bash
# Create environment (Windows)
py -3.12 -m venv venv
.\venv\Scripts\activate

# Create environment (macOS/Linux)
python3.12 -m venv venv
source venv/bin/activate
```


### 2. Install Dependencies

```Bash
pip install -r requirements.txt
python -m spacy download en_core_web_sm
python -c "import nltk; nltk.download('wordnet'); nltk.download('omw-1.4')"
```

### 3. Run the App
```Bash
streamlit run app.py
```

.



Developed as a Final Project for the "Introduction to Computing for the Social 
Sciences" course at the University of Konstanz (2026).


All references written in the end of report.