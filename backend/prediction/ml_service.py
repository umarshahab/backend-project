from pathlib import Path
from functools import lru_cache

import joblib

from ml_models.engine import DumaiEngine


BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    BASE_DIR
    / "ml_models"
    / "Model_KMeans_D_Residual_K2_Dumai.joblib"
)


@lru_cache(maxsize=1)
def load_models():
    """
    Memuat bundle model K-Means SITUAH menggunakan Joblib.
    Gunakan hanya file model dari sumber tepercaya.
    """
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"File model tidak ditemukan: {MODEL_PATH}"
        )

    models = joblib.load(MODEL_PATH)

    required_keys = {
        "nama_model",
        "jumlah_cluster",
        "model_kmeans",
        "koefisien_residual_penduduk",
        "scaler_residual_bansos",
        "scaler_residual_disabilitas",
        "scaler_fitur_akhir",
        "urutan_indikator",
        "status",
    }

    if not isinstance(models, dict):
        raise TypeError("Bundle model harus berupa dictionary.")

    missing = required_keys - set(models.keys())

    if missing:
        raise ValueError(
            f"Komponen model tidak lengkap: {sorted(missing)}"
        )

    return models


@lru_cache(maxsize=1)
def get_prediction_engine():
    """
    Membuat satu instance DumaiEngine untuk digunakan ulang.
    """
    # Pastikan bundle dapat dimuat dan strukturnya valid.
    load_models()

    return DumaiEngine(MODEL_PATH)
