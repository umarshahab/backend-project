
from pathlib import Path
import pickle

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "ml_models" / "situah_models.pkl"

_models = None


def load_models():
    """Memuat satu file pickle yang berisi lima model ML."""
    global _models

    if _models is None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"File model tidak ditemukan: {MODEL_PATH}"
            )

        with MODEL_PATH.open("rb") as file:
            _models = pickle.load(file)

    return _models
