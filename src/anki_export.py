from pathlib import Path
from datetime import datetime

import pandas as pd


ANKI_EXPORT_DIR = Path("ANKI_SAVED_DICTIONARY")
ANKI_EXPORT_DIR.mkdir(parents=True, exist_ok=True)


def make_safe_filename(prefix: str) -> str:
    timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M")
    return f"{prefix}_{timestamp}.csv"


def save_dataframe_for_anki(df: pd.DataFrame, prefix: str = "word_table"):
    """Save shown table rows to CSV that can be imported into Anki."""
    filename = make_safe_filename(prefix)
    filepath = ANKI_EXPORT_DIR / filename

    export_df = df.copy() if isinstance(df, pd.DataFrame) else pd.DataFrame()
    wanted_cols = [col for col in ["word", "meaning", "category"] if col in export_df.columns]
    export_df = export_df[wanted_cols] if wanted_cols else pd.DataFrame()

    export_df.to_csv(
        filepath,
        sep=";",
        index=False,
        header=False,
        encoding="utf-8-sig",
    )

    return filepath
