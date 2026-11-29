
import logging

from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from prediction.ml_service import get_prediction_engine
from prediction.data_adapter import (
    get_data_kelurahan,
    get_data_kesiapan,
)

logger = logging.getLogger(__name__)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def prediction_readiness(request):
    """
    Memeriksa kesiapan data sebelum model dijalankan.
    """

    try:
        result = get_data_kesiapan()

        return Response({
            "success": True,
            "data": result,
        })

    except Exception:
        logger.exception("Gagal memeriksa kesiapan data prediksi.")

        return Response({
            "success": False,
            "message": "Gagal memeriksa kesiapan data prediksi.",
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def prediction_cluster(request):
    """
    Menjalankan prediksi cluster kelurahan menggunakan K-Means.
    """

    try:
        readiness = get_data_kesiapan()

        if not readiness["siap"]:
            return Response({
                "success": False,
                "message": "Data belum memenuhi persyaratan model.",
                "data": readiness,
            }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

        df_kelurahan = get_data_kelurahan()

        engine = get_prediction_engine()

        hasil = engine.prediksi_kmeans(df_kelurahan)

        records = hasil.to_dict(orient="records")

        cluster_counts = (
            hasil["cluster_d_k2"]
            .value_counts()
            .sort_index()
            .to_dict()
        )

        models = engine.bundle

        return Response({
            "success": True,
            "model": models.get("nama_model"),
            "status_model": models.get("status"),
            "status_analisis": "USULAN_BELUM_DIVALIDASI_INSTANSI",
            "jumlah_kelurahan": len(records),
            "jumlah_cluster": models.get("jumlah_cluster"),
            "distribusi_cluster": cluster_counts,
            "hasil": records,
            "catatan": (
                "Hasil cluster merupakan keluaran analitis "
                "dan bukan penetapan prioritas resmi."
            ),
        })

    except (ValueError, TypeError) as exc:
        return Response({
            "success": False,
            "message": str(exc),
        }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

    except Exception:
        logger.exception("Gagal menjalankan prediksi K-Means.")

        return Response({
            "success": False,
            "message": "Terjadi kesalahan saat menjalankan prediksi.",
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
