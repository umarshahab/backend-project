"""Analisis Dumai V10: fungsi independen notebook untuk integrasi backend.

Tidak melakukan training pada request web; status semua rekomendasi = usulan.
Menggunakan data mentah kompatibel (36 kelurahan dan 7 kecamatan), bukan sembarang Excel.
"""
from __future__ import annotations

from itertools import permutations
from pathlib import Path
import numpy as np
import pandas as pd
from scipy import stats
from pathlib import Path
import joblib

FITUR_KEL = [
    'bansos_pbi_jk', 'bansos_pkh', 'bansos_sembako',
    'disabilitas_grand_total', 'penduduk_jumlah_penduduk'
]
IDENTITAS_KEL = ['kode_wilayah', 'nama_sumber', 'kecamatan_induk']
PETA_INDIKATOR = {
    'PBI-JK': 'bansos_pbi_jk',
    'PKH': 'bansos_pkh',
    'Sembako': 'bansos_sembako',
    'Disabilitas': 'disabilitas_grand_total',
}
KODE_ATURAN = {'pendidikan': 'PENDIDIKAN_GAP', 'kesehatan': 'KESEHATAN_IDL'}
KEGIATAN = {
    'PENDIDIKAN_GAP': [
        'Verifikasi persentase kerusakan serta sumber data per sekolah.',
        'Inventarisasi ruang kelas dan sekolah yang memerlukan pemeriksaan kondisi.',
        'Koordinasi dengan pengelola pendidikan untuk menelaah kebutuhan pemeliharaan atau rehabilitasi.'
    ],
    'KESEHATAN_IDL': [
        'Verifikasi pembilang, penyebut, dan kelengkapan pencatatan cakupan IDL.',
        'Koordinasi dengan Dinas Kesehatan dan Puskesmas terkait.',
        'Telaah kebutuhan tindak lanjut layanan imunisasi setelah validasi data.'
    ],
    'OUTLIER_KECAMATAN': [
        'Telusuri indikator dan kelurahan yang memicu sinyal outlier.',
        'Periksa kelengkapan, konsistensi, dan perbedaan definisi pencatatan.',
        'Konfirmasi hasil kepada pengelola data sektor terkait.'
    ],
    'OUTLIER_KELURAHAN': [
        'Periksa indikator ekstrem beserta nilai dan satuannya.',
        'Validasi periode pencatatan dan konteks jumlah penduduk.',
        'Mintakan klarifikasi pengelola data sebelum menyimpulkan masalah layanan.'
    ],
}


def _wajib(data: pd.DataFrame, kolom: list[str], sumber: str):
    if not isinstance(data, pd.DataFrame):
        raise TypeError(f'{sumber} harus pandas.DataFrame')
    kurang = sorted(set(kolom) - set(data.columns))
    if kurang:
        raise ValueError(f'{sumber}: kolom wajib hilang: {kurang}')


def _angka(data, columns, *, positive=None):
    for kolom in columns:
        data[kolom] = pd.to_numeric(data[kolom], errors='coerce')
        if not np.isfinite(data[kolom].to_numpy(dtype=float)).all():
            raise ValueError(f'Nilai tidak numerik atau kosong pada {kolom}')
        if (data[kolom] < 0).any():
            raise ValueError(f'Nilai negatif pada {kolom}')
    if positive and (data[positive] <= 0).any():
        raise ValueError(f'{positive} harus lebih dari nol')
    return data


def validasi_kelurahan(data: pd.DataFrame, *, wajib_lengkap=True) -> pd.DataFrame:
    _wajib(data, IDENTITAS_KEL + FITUR_KEL, 'Data kelurahan')
    df = data[IDENTITAS_KEL + FITUR_KEL].copy()
    df['kode_wilayah'] = (df['kode_wilayah'].astype('string').str.strip()
                          .str.replace(r'\.0$', '', regex=True))
    if not df['kode_wilayah'].str.fullmatch(r'\d{10}').fillna(False).all():
        raise ValueError('Kode kelurahan wajib 10 digit, dibaca sebagai teks')
    if not df['kode_wilayah'].is_unique:
        raise ValueError('Kode kelurahan duplikat')
    for c in ('nama_sumber', 'kecamatan_induk'):
        df[c] = df[c].astype('string').str.strip().str.upper()
        if df[c].isna().any() or df[c].eq('').any():
            raise ValueError(f'Nama wilayah kosong: {c}')
    _angka(df, FITUR_KEL, positive='penduduk_jumlah_penduduk')
    if wajib_lengkap and (len(df) != 36 or df['kecamatan_induk'].nunique() != 7):
        raise ValueError('Untuk studi Dumai, dibutuhkan 36 kelurahan dan 7 kecamatan')
    if not (df['kode_wilayah'].str[:6].nunique() == df['kecamatan_induk'].nunique()):
        raise ValueError('Jumlah kode kecamatan dan nama kecamatan tidak konsisten')
    return df.sort_values('kode_wilayah').reset_index(drop=True)


def baca_tabel(path: str | Path, *, sheet_name=0) -> pd.DataFrame:
    path = Path(path)
    if not path.is_file():
        raise FileNotFoundError(path)
    if path.suffix.lower() == '.csv':
        return pd.read_csv(path, dtype={'kode_wilayah': 'string', 'kode_kecamatan': 'string'})
    if path.suffix.lower() in ('.xlsx', '.xls'):
        return pd.read_excel(path, sheet_name=sheet_name,
                             dtype={'kode_wilayah': 'string', 'kode_kecamatan': 'string'})
    raise ValueError('Hanya mendukung Excel (.xlsx/.xls) atau CSV (.csv)')


def deskriptif_kelurahan(data: pd.DataFrame) -> pd.DataFrame:
    df = validasi_kelurahan(data)
    return df[FITUR_KEL].agg(['count', 'mean', 'median', 'min', 'max', 'std', 'sum']).T.reset_index(names='indikator')


def _p_adjust(p, method):
    arr = np.asarray(p, dtype=float)
    n = len(arr)
    order = np.argsort(arr)
    sorted_p = arr[order]
    if method == 'bh':
        adjust = np.minimum.accumulate((sorted_p * n / np.arange(1, n + 1))[::-1])[::-1]
    elif method == 'holm':
        adjust = np.maximum.accumulate(sorted_p * (n - np.arange(n)))
    else:
        raise ValueError(method)
    result = np.empty(n)
    result[order] = np.clip(adjust, 0, 1)
    return result


def _p_exact(x, y, method):
    """Permutation test dua sisi, seluruh 7! permutasi (menjaga ties)."""
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    if method == 'spearman':
        x, y = stats.rankdata(x), stats.rankdata(y)
    x = x - x.mean()
    y = y - y.mean()
    denom = np.linalg.norm(x) * np.linalg.norm(y)
    if denom <= 0:
        raise ValueError('Tidak bisa menguji indikator konstan')
    observed = float(x @ y / denom)
    perm = np.array(list(permutations(range(7))), dtype=np.int8)
    simulated = (y[perm] @ x) / denom
    return observed, float((np.abs(simulated) >= abs(observed) - 1e-12).mean())


def korelasi(data: pd.DataFrame, pasangan: list[tuple[str, str]]) -> pd.DataFrame:
    """Menguji pasangan kolom eksplisit; BH/Holm dihitung pada semua pasangan INPUT ini.

    n=7 => dua sisi exact permutation. n>=8 => p-value SciPy.
    Tidak otomatis meniru keluarga 81 uji pada notebook tanpa 81 pasangan yang sama.
    """
    if not pasangan:
        raise ValueError('Daftar pasangan korelasi harus diberikan; contoh [("x", "y")]')
    _wajib(data, sorted({c for p in pasangan for c in p}), 'Korelasi')
    hasil = []
    for xcol, ycol in pasangan:
        df = data[[xcol, ycol]].apply(pd.to_numeric, errors='coerce').dropna()
        x, y = df[xcol].to_numpy(dtype=float), df[ycol].to_numpy(dtype=float)
        n = len(df)
        if n < 4 or np.std(x) == 0 or np.std(y) == 0:
            raise ValueError(f'{xcol}/{ycol}: n<4 atau indikator konstan')
        if n == 7:
            r, pp = _p_exact(x, y, 'pearson')
            rho, ps = _p_exact(x, y, 'spearman')
            dasar = 'EXACT_PERMUTATION_7!'
        else:
            r, pp = stats.pearsonr(x, y)
            rho, ps = stats.spearmanr(x, y)
            dasar = 'SCIPY_APPROX_OR_PARAMETRIC'
        hasil.append({'kolom_x': xcol, 'kolom_y': ycol, 'jumlah_observasi': n,
                      'pearson_r': float(r), 'pearson_p_raw': float(pp),
                      'spearman_rho': float(rho), 'spearman_p_raw': float(ps),
                      'metode_p': dasar})
    out = pd.DataFrame(hasil)
    for m in ('pearson', 'spearman'):
        p = out[m + '_p_raw'].to_numpy(dtype=float)
        out[m + '_p_bh'] = _p_adjust(p, 'bh')
        out[m + '_p_holm'] = _p_adjust(p, 'holm')
    return out


def deteksi_outlier(data: pd.DataFrame):
    """Mengikuti Cell90: 4 indikator x 2 skala, IQR 1.5, MAD 3.5."""
    kel = validasi_kelurahan(data)
    results = []
    for nama, col in PETA_INDIKATOR.items():
        for skala in ('JUMLAH', 'PER_1000_PENDUDUK'):
            data = kel[IDENTITAS_KEL].copy()
            data['nilai'] = (kel[col].to_numpy(dtype=float) if skala == 'JUMLAH'
                             else (kel[col] / kel['penduduk_jumlah_penduduk'] * 1000).to_numpy(dtype=float))
            nilai = data['nilai'].astype(float)
            q1, q3 = float(nilai.quantile(.25)), float(nilai.quantile(.75))
            iqr = q3 - q1
            median = float(nilai.median())
            mad = float(np.median(np.abs(nilai.to_numpy() - median)))
            lo, hi = q1 - 1.5 * iqr, q3 + 1.5 * iqr
            flag_iqr = (nilai < lo) | (nilai > hi)
            if mad > 0:
                mz = 0.6745 * (nilai - median) / mad
                flag_mad = mz.abs() > 3.5
            else:
                mz = pd.Series(np.nan, index=nilai.index)
                flag_mad = pd.Series(False, index=nilai.index)
            data['indikator'] = nama
            data['skala'] = skala
            data['median'] = median
            data['q1'] = q1
            data['q3'] = q3
            data['iqr'] = iqr
            data['batas_bawah_iqr'] = lo
            data['batas_atas_iqr'] = hi
            data['mad'] = mad
            data['modified_z_score'] = mz
            data['outlier_iqr'] = flag_iqr
            data['outlier_mad'] = flag_mad
            data['perlu_tinjau'] = flag_iqr | flag_mad
            results.append(data)
    detail = pd.concat(results, ignore_index=True)
    flags = detail.loc[detail['perlu_tinjau']].copy()
    if flags.empty:
        kel_tinjau = pd.DataFrame(columns=IDENTITAS_KEL + [
            'jumlah_indikator_terdeteksi','jumlah_kondisi_terdeteksi','indikator_terdeteksi'])
    else:
        kel_tinjau = flags.groupby(IDENTITAS_KEL, as_index=False).agg(
            jumlah_indikator_terdeteksi=('indikator', 'nunique'),
            jumlah_kondisi_terdeteksi=('perlu_tinjau', 'sum'),
            indikator_terdeteksi=('indikator', lambda s: ', '.join(sorted(set(s)))))
    return {'detail': detail, 'flags': flags, 'kelurahan_tinjau': kel_tinjau}


def hitung_gap(data_kecamatan: pd.DataFrame, *, persen_rusak_kota: float,
               persen_idl_kota: float) -> pd.DataFrame:
    """Pembanding kota WAJIB berasal dari agregat sumber, bukan rerata 7 kecamatan."""
    wajib = ['nama_kecamatan', 'pendidikan_sd_smp_persen_ruang_rusak', 'imunisasi_idl_persen_hitung']
    _wajib(data_kecamatan, wajib, 'Data kecamatan')
    df = data_kecamatan.copy()
    df['nama_kecamatan'] = df['nama_kecamatan'].astype('string').str.upper().str.strip()
    if len(df) != 7 or not df['nama_kecamatan'].is_unique:
        raise ValueError('Gap Dumai memerlukan 7 kecamatan unik')
    for kolom in wajib[1:]:
        df[kolom] = pd.to_numeric(df[kolom], errors='coerce')
        if df[kolom].isna().any() or (~df[kolom].between(0, 100)).any():
            raise ValueError(f'Persentase tidak valid: {kolom}')
    if any(not np.isfinite(float(v)) or not 0 <= float(v) <= 100
           for v in (persen_rusak_kota, persen_idl_kota)):
        raise ValueError('Pembanding kota harus persentase valid (0–100)')
    df['gap_kerusakan_pp'] = df['pendidikan_sd_smp_persen_ruang_rusak'] - float(persen_rusak_kota)
    df['gap_idl_pp'] = float(persen_idl_kota) - df['imunisasi_idl_persen_hitung']
    df['sinyal_kerusakan_relatif'] = df['gap_kerusakan_pp'] > 0
    df['sinyal_idl_relatif'] = df['gap_idl_pp'] > 0
    df['jumlah_sinyal_relatif'] = (df['sinyal_kerusakan_relatif'].astype(int)
                                    + df['sinyal_idl_relatif'].astype(int))
    return df


# ============================================================
# ANALISIS KERUSAKAN PENDIDIKAN SD
# ============================================================

KOLOM_PENDIDIKAN_SD = [
    'nama_kecamatan',
    'jumlah_sekolah',
    'ruang_kelas_baik',
    'rusak_ringan',
    'rusak_sedang',
    'rusak_berat',
    'total_ruang_rusak',
    'total_ruang_kelas',
]


def hitung_gap_pendidikan_sd(data_kecamatan: pd.DataFrame) -> pd.DataFrame:
    """
    Menghitung persentase kerusakan SD setiap kecamatan
    dan membandingkannya dengan agregat Kota Dumai.

    Pembanding kota dihitung dari total ruang kelas,
    bukan rata-rata persentase tujuh kecamatan.
    """

    _wajib(
        data_kecamatan,
        KOLOM_PENDIDIKAN_SD,
        'Data pendidikan SD'
    )

    df = data_kecamatan.copy()

    df['nama_kecamatan'] = (
        df['nama_kecamatan']
        .astype('string')
        .str.strip()
        .str.upper()
    )

    if len(df) != 7 or not df['nama_kecamatan'].is_unique:
        raise ValueError(
            'Analisis pendidikan SD memerlukan 7 kecamatan unik.'
        )

    kolom_angka = [
        'jumlah_sekolah',
        'ruang_kelas_baik',
        'rusak_ringan',
        'rusak_sedang',
        'rusak_berat',
        'total_ruang_rusak',
        'total_ruang_kelas',
    ]

    for kolom in kolom_angka:
        df[kolom] = pd.to_numeric(
            df[kolom],
            errors='coerce'
        )

        if (
            df[kolom].isna().any()
            or not np.isfinite(df[kolom].to_numpy(dtype=float)).all()
            or (df[kolom] < 0).any()
        ):
            raise ValueError(
                f'Data pendidikan SD tidak valid: {kolom}'
            )

    # Kecamatan tanpa data tidak boleh dianggap memiliki
    # persentase kerusakan 0%.
    if (
        (df['jumlah_sekolah'] <= 0).any()
        or (df['total_ruang_kelas'] <= 0).any()
    ):
        raise ValueError(
            'Ada kecamatan yang belum memiliki data ruang kelas SD.'
        )

    # Hitung ulang dari komponen untuk menjaga konsistensi.
    df['total_ruang_rusak'] = (
        df['rusak_ringan']
        + df['rusak_sedang']
        + df['rusak_berat']
    )

    df['total_ruang_kelas'] = (
        df['ruang_kelas_baik']
        + df['total_ruang_rusak']
    )

    df['pendidikan_sd_persen_ruang_rusak'] = (
        df['total_ruang_rusak']
        / df['total_ruang_kelas']
        * 100
    )

    if (df['total_ruang_kelas'] <= 0).any():
        raise ValueError(
            'Total ruang kelas harus lebih besar dari nol.'
        )

    # Agregat kota dihitung dengan pembobotan jumlah ruang kelas.
    total_rusak_kota = df['total_ruang_rusak'].sum()
    total_ruang_kota = df['total_ruang_kelas'].sum()

    persen_rusak_kota = (
        total_rusak_kota / total_ruang_kota * 100
    )

    df['persentase_rusak_kota'] = persen_rusak_kota

    df['gap_kerusakan_pp'] = (
        df['pendidikan_sd_persen_ruang_rusak']
        - persen_rusak_kota
    )

    df['sinyal_di_atas_rata_kota'] = (
        df['gap_kerusakan_pp'] > 0
    )

    df['peringkat_kerusakan'] = (
        df['pendidikan_sd_persen_ruang_rusak']
        .rank(method='min', ascending=False)
        .astype(int)
    )

    df = df.sort_values(
        'peringkat_kerusakan'
    ).reset_index(drop=True)

    df.attrs['persen_rusak_kota'] = float(persen_rusak_kota)
    df.attrs['total_ruang_rusak_kota'] = int(total_rusak_kota)
    df.attrs['total_ruang_kelas_kota'] = int(total_ruang_kota)

    return df


def rekomendasi_pendidikan_sd(
    data_gap: pd.DataFrame
) -> pd.DataFrame:
    """
    Membentuk rekomendasi awal berdasarkan kondisi
    kerusakan ruang kelas SD.

    Hasil bersifat usulan untuk verifikasi instansi,
    bukan penetapan prioritas resmi.
    """

    _wajib(
        data_gap,
        [
            'nama_kecamatan',
            'jumlah_sekolah',
            'rusak_berat',
            'total_ruang_rusak',
            'pendidikan_sd_persen_ruang_rusak',
            'gap_kerusakan_pp',
            'peringkat_kerusakan',
        ],
        'Gap pendidikan SD'
    )

    hasil = []

    for _, row in data_gap.iterrows():
        nama = str(row['nama_kecamatan'])
        persen = float(
            row['pendidikan_sd_persen_ruang_rusak']
        )
        gap = float(row['gap_kerusakan_pp'])
        rusak_berat = int(row['rusak_berat'])
        peringkat = int(row['peringkat_kerusakan'])

        if peringkat == 1:
            tingkat_telaah = 'Tertinggi'
        elif peringkat <= 3:
            tingkat_telaah = 'Perlu perhatian'
        else:
            tingkat_telaah = 'Pemantauan'

        if gap > 0:
            hasil_temuan = (
                f'Persentase kerusakan ruang kelas SD-SMP di {nama} '
                f'{persen:.2f}%, atau {gap:.2f} poin persentase '
                f'di atas agregat Kota Dumai.'
            )
        else:
            hasil_temuan = (
                f'Persentase kerusakan ruang kelas SD-SMP di {nama} '
                f'{persen:.2f}%, atau {abs(gap):.2f} poin persentase '
                f'di bawah agregat Kota Dumai.'
            )

        kegiatan = [
            'Verifikasi kondisi ruang kelas pada sekolah yang memiliki kerusakan.',
            'Periksa kebutuhan pemeliharaan dan rehabilitasi berdasarkan tingkat kerusakan.',
            'Validasi jumlah ruang kelas rusak berat bersama perangkat daerah terkait.',
        ]

        daftar_sekolah = row.get('daftar_sekolah', [])

        if isinstance(daftar_sekolah, str):
            import json
            daftar_sekolah = json.loads(daftar_sekolah)

        if not isinstance(daftar_sekolah, list):
            daftar_sekolah = []

        daftar_sekolah_normal = []
        for s in daftar_sekolah:
            if not isinstance(s, dict):
                continue
            baik = int(s.get('ruang_kelas_baik', 0) or 0)
            ringan = int(s.get('rusak_ringan', 0) or 0)
            sedang = int(s.get('rusak_sedang', 0) or 0)
            berat = int(s.get('rusak_berat', 0) or 0)
            total_rusak = int(s.get('total_ruang_rusak', ringan + sedang + berat) or 0)
            total_kelas = int(s.get('total_ruang_kelas', baik + ringan + sedang + berat) or 0)
            persen_sekolah = (
                round(float(s['persen_rusak']), 2)
                if s.get('persen_rusak') is not None
                else (round(100.0 * total_rusak / total_kelas, 2) if total_kelas > 0 else 0.0)
            )
            daftar_sekolah_normal.append({
                'npsn': str(s.get('npsn', '') or ''),
                'nama_sekolah': str(s.get('nama_sekolah', '') or ''),
                'jenjang': str(s.get('jenjang', '') or ''),
                'ruang_kelas_baik': baik,
                'rusak_ringan': ringan,
                'rusak_sedang': sedang,
                'rusak_berat': berat,
                'total_ruang_rusak': total_rusak,
                'total_ruang_kelas': total_kelas,
                'persen_rusak': persen_sekolah,
            })

        hasil.append({
            'wilayah': nama,
            'sektor': 'Pendidikan',
            'indikator': 'Persentase kerusakan ruang kelas SD-SMP',
            'daftar_sekolah': daftar_sekolah_normal,
            'jumlah_sekolah_terdata': int(row['jumlah_sekolah']),
            'persentase_kerusakan': round(persen, 2),
            'gap_terhadap_kota_pp': round(gap, 2),
            'jumlah_ruang_rusak': int(row['total_ruang_rusak']),
            'jumlah_ruang_rusak_berat': rusak_berat,
            'peringkat_kerusakan': peringkat,
            'tingkat_telaah': tingkat_telaah,
            'hasil_temuan': hasil_temuan,
            'rekomendasi_kegiatan': ' '.join(
                f'{i}. {k}'
                for i, k in enumerate(kegiatan, 1)
            ),
            'status_rekomendasi': 'USULAN_BELUM_DIVALIDASI_INSTANSI',
        })

    return pd.DataFrame(hasil)



def screening(gap: pd.DataFrame, kelurahan_tinjau: pd.DataFrame) -> pd.DataFrame:
    _wajib(gap, ['nama_kecamatan','gap_kerusakan_pp','gap_idl_pp'], 'Gap')
    _wajib(kelurahan_tinjau, ['kecamatan_induk','kode_wilayah'], 'Outlier')
    df = gap.copy()
    count = kelurahan_tinjau.groupby('kecamatan_induk')['kode_wilayah'].nunique()
    df['kelurahan_bertanda'] = df['nama_kecamatan'].map(count).fillna(0).astype(int)
    df['jumlah_sinyal_relatif'] = (df['gap_kerusakan_pp'].gt(0).astype(int)
                                     + df['gap_idl_pp'].gt(0).astype(int))
    df['kategori_screening'] = np.select(
        [(df['jumlah_sinyal_relatif'] > 0) & (df['kelurahan_bertanda'] > 0),
         (df['jumlah_sinyal_relatif'] > 0),
         (df['kelurahan_bertanda'] > 0)],
        ['GAP_DAN_OUTLIER_TERAMATI','HANYA_GAP_TERAMATI','HANYA_OUTLIER_TERAMATI'],
        default='TIDAK_ADA_SINYAL_PADA_INDIKATOR_DIUJI')
    return df


def _jenis_sektor(indikator: str) -> str:
    t = str(indikator).lower()
    b = any(x in t for x in ('pbi', 'pkh', 'sembako', 'bansos'))
    d = any(x in t for x in ('disabilitas', 'difabel'))
    if b and d:
        return 'Sosial (BANSOS dan disabilitas)'
    if b:
        return 'Sosial / BANSOS'
    if d:
        return 'Sosial / disabilitas'
    return 'Lintas sektor'


def _kegiatan_outlier(sektor):
    if sektor == 'Sosial / BANSOS':
        return [
            'Validasi jumlah serta satuan PBI-JK/PKH/Sembako pada kelurahan terdeteksi.',
            'Telaah konsistensi sumber dan konteks penduduk, bukan indikator kemiskinan.',
            'Koordinasi dengan pengelola program BANSOS sebelum menetapkan kegiatan.']
    if sektor == 'Sosial / disabilitas':
        return [
            'Validasi kategori dan jumlah pencatatan disabilitas.',
            'Periksa kelengkapan pendataan dan konteks jumlah penduduk.',
            'Koordinasi kebutuhan pendataan atau akses layanan dengan perangkat terkait.']
    if sektor == 'Sosial (BANSOS dan disabilitas)':
        return [
            'Verifikasi secara terpisah indikator BANSOS dan disabilitas.',
            'Telaah definisi, periode data dan ukuran penduduk.',
            'Koordinasi tindak lanjut lintas instansi setelah validasi.']
    return KEGIATAN['OUTLIER_KELURAHAN']


def rekomendasi_dan_kesimpulan(screened: pd.DataFrame, klaster: pd.DataFrame,
                                tinjau: pd.DataFrame, korelasi_df: pd.DataFrame | None = None):
    """Rule berdasarkan Cell112–113, tetapi fleksibel terhadap jumlah temuan baru.

    Tidak mengklaim kesalahan layanan, prioritas, ataupun efektivitas program.
    """
    _wajib(screened, ['nama_kecamatan','gap_kerusakan_pp','gap_idl_pp','kelurahan_bertanda'], 'Screening')
    _wajib(klaster, ['kode_wilayah','nama_sumber','kecamatan_induk','cluster_d_k2'], 'Cluster')
    _wajib(tinjau, IDENTITAS_KEL + ['jumlah_kondisi_terdeteksi','indikator_terdeteksi'], 'Outlier')
    temu = []
    def tambah(wilayah, level, kode, insight, sektor, nama_indikator='', parent='', flags=0, cluster=''):
        temu.append(dict(id_temuan=f'INS-{len(temu)+1:03d}', wilayah=wilayah, tingkat_wilayah=level,
                        kode_aturan=kode, insight=insight, masalah=insight, sektor=sektor,
                        indikator_pemicu=nama_indikator, kecamatan_induk=parent,
                        jumlah_flag_outlier=flags, cluster_kontekstual=cluster,
                        status='KANDIDAT_VERIFIKASI'))
    for _, row in screened.sort_values('nama_kecamatan').iterrows():
        nama = str(row['nama_kecamatan'])
        notes = (f" Terdapat {int(row['kelurahan_bertanda'])} kelurahan dengan outlier."
                 if int(row['kelurahan_bertanda']) else '')
        if float(row['gap_kerusakan_pp']) > 0:
            v = float(row['gap_kerusakan_pp'])
            tambah(nama, 'KECAMATAN', 'PENDIDIKAN_GAP',
                   f'Ruang kelas rusak {v:.2f} pp di atas agregat Kota Dumai.' + notes,
                   'Pendidikan','Persentase ruang kelas rusak')
        if float(row['gap_idl_pp']) > 0:
            v = float(row['gap_idl_pp'])
            tambah(nama,'KECAMATAN','KESEHATAN_IDL',
                   f'Cakupan IDL {v:.2f} pp di bawah agregat Kota Dumai.' + notes,
                   'Kesehatan','Cakupan IDL')
        if (float(row['gap_kerusakan_pp']) <= 0 and float(row['gap_idl_pp']) <= 0
            and int(row['kelurahan_bertanda']) > 0):
            tambah(nama,'KECAMATAN','OUTLIER_KECAMATAN',
                   f'Terdapat outlier administratif di {int(row["kelurahan_bertanda"])} kelurahan tanpa gap pada indikator yang diuji.',
                   'Lintas sektor','Indikator administratif ekstrem')
    joined = tinjau.merge(klaster[['kode_wilayah','cluster_d_k2']], on='kode_wilayah',
                         how='left', validate='one_to_one')
    if joined['cluster_d_k2'].isna().any():
        raise ValueError('Ada kode outlier yang tidak ditemukan di data cluster')
    for _, row in joined.sort_values('kode_wilayah').iterrows():
        ind = str(row['indikator_terdeteksi'])
        sektor = _jenis_sektor(ind)
        jumlah = int(row['jumlah_kondisi_terdeteksi'])
        c = str(row['cluster_d_k2'])
        tambah(str(row['nama_sumber']),'KELURAHAN','OUTLIER_KELURAHAN',
               f'Terdapat {jumlah} flag outlier pada indikator {ind}; cluster {c} sebagai konteks, bukan validasi independen.',
               sektor, ind, parent=str(row['kecamatan_induk']), flags=jumlah, cluster=c)
    insight = pd.DataFrame(temu)
    rek = []
    for r in temu:
        aturan = r['kode_aturan']
        if aturan == 'OUTLIER_KELURAHAN':
            kegiatan = _kegiatan_outlier(r['sektor'])
        else:
            kegiatan = KEGIATAN[aturan]
        rek.append(dict(id_temuan=r['id_temuan'], wilayah=r['wilayah'],
                        tingkat_wilayah=r['tingkat_wilayah'], sektor=r['sektor'],
                        hasil_temuan=r['insight'],
                        rekomendasi_kegiatan=' '.join(f'{i}. {v}' for i,v in enumerate(kegiatan,1)),
                        dasar_rule=aturan, status_rekomendasi='USULAN_BELUM_DIVALIDASI_INSTANSI'))
    rekom = pd.DataFrame(rek)
    sections = [
        {'bagian':'Cakupan','kesimpulan':f'Analisis mencakup {len(screened)} kecamatan dan {len(klaster)} kelurahan.'},
        {'bagian':'Kesenjangan relatif','kesimpulan':f'Ditemukan {sum(r["kode_aturan"] in ("PENDIDIKAN_GAP","KESEHATAN_IDL") for r in temu)} sinyal gap dibanding agregat kota.'},
        {'bagian':'Outlier kelurahan','kesimpulan':f'{len(tinjau)} kelurahan memiliki {int(tinjau["jumlah_kondisi_terdeteksi"].sum()) if len(tinjau) else 0} flag outlier administratif.'},
        {'bagian':'Klaster','kesimpulan':f'Distribusi K-Means: {klaster["cluster_d_k2"].value_counts().to_dict()}. Label bukan tingkat kemiskinan.'},
        {'bagian':'Asosiasi','kesimpulan': ('Korelasi dihitung pada pasangan indikator yang diberikan; bukan hubungan sebab-akibat.'
                                         if korelasi_df is not None else 'Korelasi tidak dihitung karena pasangan indikator belum diberikan.')},
        {'bagian':'Arah kegiatan','kesimpulan':'Rekomendasi awal berupa validasi data, koordinasi instansi, dan penelaahan kebutuhan layanan.'},
        {'bagian':'Batasan','kesimpulan':'Gap dibanding agregat kota; outlier tidak membuktikan kesalahan; hasil belum diverifikasi ahli.'},
    ]
    kesimpulan = pd.DataFrame(sections)
    return {'insight': insight, 'rekomendasi': rekom,
            'kesimpulan': kesimpulan, 'kesimpulan_teks': '\n'.join(
                f'{s["bagian"]}: {s["kesimpulan"]}' for s in sections)}


def _jsonable(val):
    if isinstance(val, pd.DataFrame):
        return val.where(pd.notna(val), None).replace({np.nan: None}).to_dict(orient='records')
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating,)):
        return float(val)
    return val


class DumaiEngine:
    """Pemanggilan tunggal untuk backend Django/FastAPI/Flask.

    Model file harus disediakan oleh pemilik proyek; load hanya dari sumber tepercaya.
    """
    def __init__(self, model_source):
        """
        Menerima model bundle yang sudah dimuat atau path file joblib.

        Jika menerima dictionary, model tidak dimuat ulang.
        Jika menerima path, model dimuat langsung dari file.
        """

        if isinstance(model_source, dict):
            self.models = model_source
            self.bundle = self.models
            self.model_path = None

        else:
            self.model_path = Path(model_source)

            if not self.model_path.exists():
                raise FileNotFoundError(
                    f"File model tidak ditemukan: {self.model_path}"
                )

            self.models = joblib.load(self.model_path)
            self.bundle = self.models

        if not isinstance(self.models, dict):
            raise TypeError(
                "Bundle model harus berupa dictionary."
            )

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

        missing = required_keys - set(self.models.keys())

        if missing:
            raise ValueError(
                f"Komponen model tidak lengkap: {sorted(missing)}"
            )

    def prediksi_kmeans(self, data_kelurahan: pd.DataFrame) -> pd.DataFrame:
        kel = validasi_kelurahan(data_kelurahan)
        penduduk = kel['penduduk_jumlah_penduduk'].to_numpy(dtype=float)
        residual = {}
        for ind in self.bundle['urutan_indikator']:
            koef = np.asarray(self.bundle['koefisien_residual_penduduk'][ind], dtype=float)
            if koef.shape != (2,):
                raise ValueError(f'Koefisien residual tidak valid: {ind}')
            residual[ind] = kel[ind].to_numpy(dtype=float) - (koef[0] + koef[1] * penduduk)
        rb = np.column_stack([residual[k] for k in FITUR_KEL[:3]])
        z = self.bundle['scaler_residual_bansos'].transform(rb)
        zd = self.bundle['scaler_residual_disabilitas'].transform(
            residual['disabilitas_grand_total'].reshape(-1, 1))
        features = np.column_stack([z[:, 0], (z[:, 1] + z[:, 2]) / 2, zd[:, 0]])
        X = self.bundle['scaler_fitur_akhir'].transform(features)
        prediction = self.bundle['model_kmeans'].predict(X)
        out = kel[IDENTITAS_KEL].copy()
        out['cluster_d_k2'] = [f'C{int(v)+1}' for v in prediction]
        return out

    def proses(self, df_kelurahan: pd.DataFrame, df_kecamatan: pd.DataFrame, *,
              persen_rusak_kota: float, persen_idl_kota: float,
              pasangan_korelasi_kelurahan=None, pasangan_korelasi_kecamatan=None):
        klaster = self.prediksi_kmeans(df_kelurahan)
        outlier = deteksi_outlier(df_kelurahan)
        gap = hitung_gap(df_kecamatan, persen_rusak_kota=persen_rusak_kota,
                         persen_idl_kota=persen_idl_kota)
        scan = screening(gap, outlier['kelurahan_tinjau'])
        hasil_korelasi = []
        if pasangan_korelasi_kelurahan:
            hasil_korelasi.append(korelasi(validasi_kelurahan(df_kelurahan),
                                          pasangan_korelasi_kelurahan))
        if pasangan_korelasi_kecamatan:
            hasil_korelasi.append(korelasi(df_kecamatan, pasangan_korelasi_kecamatan))
        corr = pd.concat(hasil_korelasi, ignore_index=True) if hasil_korelasi else None
        hasil = rekomendasi_dan_kesimpulan(scan, klaster, outlier['kelurahan_tinjau'], corr)
        return {
            'versi': 'prototype-0.1',
            'status': 'USULAN_BELUM_DIVALIDASI_INSTANSI',
            'ringkasan': {
                'jumlah_kecamatan': len(gap), 'jumlah_kelurahan': len(klaster),
                'jumlah_cluster': klaster['cluster_d_k2'].value_counts().to_dict(),
                'jumlah_kelurahan_outlier': len(outlier['kelurahan_tinjau']),
                'jumlah_flag_outlier': len(outlier['flags']),
                'jumlah_insight': len(hasil['insight']),
                'jumlah_rekomendasi': len(hasil['rekomendasi']),
                'korelasi_dijalankan': corr is not None,
            },
            'insight': _jsonable(hasil['insight']),
            'rekomendasi': _jsonable(hasil['rekomendasi']),
            'kesimpulan': _jsonable(hasil['kesimpulan']),
            'kesimpulan_teks': hasil['kesimpulan_teks'],
            'batasan': ('Memerlukan verifikasi data, tahun, satuan, dan ahli; '
                        'tidak menyatakan sebab-akibat, kemiskinan, atau prioritas resmi.'),
        }
