import sys
import pandas as pd
import streamlit as st
from src.analyzer import (
    extract_unique_verbs_from_df,
    filter_by_level,
    load_stopwords,
    spacy_analyze,
)
from src.fallback_lemmatizer import simple_analyze
from src.anki_export import save_dataframe_for_anki
from src.cefr import load_cefr
from src.empath_categories import (
    add_categories_to_dataframe,
    build_word_to_categories,
    load_empath_categories,
)
from src.meaning import get_meaning

st.set_page_config(page_title="Vocabulary Learner", layout="centered")

st.title("Vocabulary Learner")
st.subheader("Simple Text Analysis Dashboard")
st.caption("Paste English text, choose your level, and analyze the words.")

# Check if spaCy is available
# If spaCy cannot be imported, the app will use a simple fallback analysis.
try:
    import spacy 
    SPACY_AVAILABLE = True
except Exception:
    SPACY_AVAILABLE = False

#These resources are cached so they are not loaded again on every rerun.
@st.cache_data
def load_resources():
    stopwords = load_stopwords()
    cefr_dict = load_cefr()
    categories = load_empath_categories()
    word_to_categories = build_word_to_categories(categories)
    return stopwords, cefr_dict, categories, word_to_categories

STOPWORDS, CEFR_DICT, EMPATH_CATEGORIES, WORD_TO_CATEGORIES = load_resources()
CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"]

# Cache word meanings to avoid slow WordNet lookups
@st.cache_data
def get_cached_meaning(word: str, pos_tag: str | None = None) -> str:
    return get_meaning(word, pos_tag)

#Initialize session state 
#These values help the app remember analysis results and input text.
if "analysis_result" not in st.session_state:
    st.session_state["analysis_result"] = None

if "input_text" not in st.session_state:
    st.session_state["input_text"] = ""

if "clear_input" not in st.session_state:
    st.session_state["clear_input"] = False

# Add "to" before verbs so they are shown in infinitive form.
def format_word(word: str, is_verb: bool) -> str:
    if is_verb and isinstance(word, str) and not word.lower().startswith("to "):
        return f"to {word}"
    return word

#This function runs the text analysis and prepares the final table for display.
def run_analysis(text: str, level: str, include_above_level: bool):
    # Try spaCy analysis first.
    # If it fails, use simple analysis instead.
    try:
        df = spacy_analyze(text, STOPWORDS)
        verbs_infinitive = extract_unique_verbs_from_df(df)
        fallback_message = None
    except Exception as exc:
        df = simple_analyze(text, STOPWORDS)
        verbs_infinitive = []
        fallback_message = str(exc)

    #Match each word with its CEFR level from the dictionary.
    cefr_values = []
    for word in df["word"]:
        cefr_values.append(CEFR_DICT.get(word))

    df["cefr"] = cefr_values

    #If POS tags exist, use them for better dictionary meanings.
    meanings = []

    if "pos" in df.columns:
        for _, row in df.iterrows():
            word = row["word"]
            pos = row.get("pos")
            meanings.append(get_cached_meaning(word, pos))
    else:
        for word in df["word"]:
            meanings.append(get_cached_meaning(word, None))

    df["meaning"] = meanings

    # Keep only the selected CEFR level, mark verbs, and add Empath categories.
    df = filter_by_level(df, level, include_above_level=include_above_level)

    verb_lemmas = set()
    for verb in verbs_infinitive:
        if isinstance(verb, str) and verb.lower().startswith("to "):
            lemma = verb[3:].strip().lower()
            if lemma:
                verb_lemmas.add(lemma)
    df["is_verb"] = df["word"].isin(verb_lemmas)

    df = add_categories_to_dataframe(df, WORD_TO_CATEGORIES, EMPATH_CATEGORIES)

    shown_df = df.copy()

    # Show verbs with "to" in the output table.
    if "is_verb" in shown_df.columns:

        formatted_words = []

        for _, row in shown_df.iterrows():
            word = row["word"]
            is_verb = bool(row.get("is_verb", False))

            formatted_words.append(
                format_word(word, is_verb)
            )

        shown_df["word"] = formatted_words

    # Keep only the columns needed for the app table.
    table_columns = []

    for column in ["word", "category", "category_source", "meaning"]:
        if column in shown_df.columns:
            table_columns.append(column)

    if table_columns:
        shown_df = shown_df[table_columns].copy()
    else:
        shown_df = pd.DataFrame()

    return {
        "table_df": shown_df,
        "fallback_message": fallback_message,
        "selected_level": level,
        "include_above_level": include_above_level,
    }

# Clear the saved analysis result.
def reset_analysis() -> None:
    st.session_state["analysis_result"] = None


#Show spaCy warning if needed
if not SPACY_AVAILABLE:
    st.warning(
        f"spaCy is unavailable in this interpreter (Python {sys.version.split()[0]}). "
        "The app will use simple analysis instead."
    )


# The user selects a CEFR level and chooses whether to include higher-level words.
level = st.selectbox("Your English level (CEFR)", CEFR_LEVELS, index=2)
include_above_level = st.checkbox("Learn all words above my level")


#Clear input if requested
if st.session_state["clear_input"]:
    st.session_state["input_text"] = ""
    st.session_state["clear_input"] = False

# Text input 
text = st.text_area(
    "Paste your English text here",
    height=220,
    placeholder="Paste any English text here...",
    key="input_text",
)

#ANALYZE BUTTON
#Validate the input before running the analysis.
if st.button("Analyze", type="primary", use_container_width=True):
    if not text.strip():
        reset_analysis()
        st.warning("Please enter some text.")
    #here we check is it english text (simply)
    elif not any("a" <= ch.lower() <= "z" for ch in text):
        reset_analysis()
        st.warning("Please enter text in English.")
    else:
        st.session_state["analysis_result"] = run_analysis(text, level, include_above_level)


#Read saved analysis result
analysis_result = st.session_state.get("analysis_result")


#Show analysis output
if analysis_result is not None:
    fallback_message = analysis_result.get("fallback_message")
    table_df = analysis_result.get("table_df", pd.DataFrame())
    selected_level = analysis_result.get("selected_level")
    include_above = analysis_result.get("include_above_level", False)

    #fallback warning if spaCy analysis failed.
    if fallback_message:
        st.warning(fallback_message)
        st.caption("spaCy features are temporarily disabled, so the app used simple analysis.")

    #current filter
    if include_above:
        st.caption(f"Showing words for level {selected_level} and above.")
    else:
        st.caption(f"Showing words for level {selected_level} only.")

    st.subheader("Word Table")

    # Show the result table if words were found.
    if isinstance(table_df, pd.DataFrame) and not table_df.empty:
        st.dataframe(table_df, use_container_width=True, hide_index=True)

        # Save the shown table for Anki export.
        if st.button("Save shown words for Anki", use_container_width=True):
            saved_path = save_dataframe_for_anki(table_df, prefix="word_table")
            st.success(f"Saved to ANKI_SAVED_DICTIONARY: {saved_path.name}")
    else:
        st.info("No words found for this level.")

    #Start a new analysis and clear the input box.
    if st.button("New analysis", use_container_width=True):
        reset_analysis()
        st.session_state["clear_input"] = True
        st.rerun()