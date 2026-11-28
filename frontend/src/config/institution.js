import pkg from '../../package.json'

/**
 * Satu-satunya sumber data identitas institusi & aplikasi.
 * Jangan menulis alamat, telepon, atau nama pejabat terpisah-pisah di komponen.
 */
export const APP = {
  name: 'SI TUAH',
  fullName: 'Sistem Informasi Terpadu untuk Analitik dan Hasil',
  version: pkg.version,
}

export const INSTITUTION = {
  government: 'Pemerintah Kota Dumai',
  agency: 'Dinas Komunikasi, Informatika, Statistik dan Persandian',
  agencyShort: 'Diskominfo Kota Dumai',
  website: 'https://dumaikota.go.id',
  email: 'diskominfo@dumaikota.go.id',
  phone: '(0765) 31007',
  address: 'Jl. H.R. Soebrantas No. 01, Kompleks Perkantoran Walikota Dumai, Riau 28815',

  // Pejabat yang menandatangani dokumen dinas
  head: {
    title: 'Kepala Dinas Kominfo Kota Dumai',
    name: 'Drs. H. KHAIRIL ANWAR, M.Si',
    nip: '19710815 199803 1 004',
  },
}
