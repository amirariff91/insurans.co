// Follow-up questions for specific situations. Phone numbers and service details
// come from the company record displayed immediately above these checklists.
type CompanyCheck = {
  heading: string;
  intro: string;
  items: string[];
  outro: string;
};

export const companyChecks: Partial<Record<string, CompanyCheck>> = {
  allianz: {
    heading: 'Apa yang perlu diberitahu kepada Road Rangers?',
    intro: 'Untuk bantuan di jalan raya, cari tempat yang selamat dahulu. Jika anda memandu kereta ahli keluarga, beritahu petugas nama pemegang polisi dan nama anda sebagai pemandu. Sediakan maklumat berikut setakat yang ada.',
    items: [
      'Nombor pendaftaran kenderaan dan nombor polisi motor Allianz.',
      'Lokasi pada peta, arah perjalanan dan jalan masuk terdekat. Jika berada di lebuh raya, nyatakan penanda kilometer yang kelihatan dari tempat selamat.',
      'Keadaan kereta, termasuk sama ada roda tersangkut atau kenderaan berada di tempat letak kereta yang rendah.',
      'Nombor yang boleh dihubungi sekiranya pemandu trak memerlukan panduan arah.',
    ],
    outro: 'Minta butiran trak yang dihantar, destinasi bengkel dan anggaran caj jika ada. Simpan rujukan bantuan dan tanya sama ada anda juga perlu membuka fail tuntutan. Jika pemilik polisi menguruskan susulan, berikan kedua-dua nombor rujukan kepadanya.',
  },
  prudential: {
    heading: 'Persediaan untuk kemasukan wad yang dirancang',
    intro: 'Baca nama penerbit pada kad perubatan atau jadual polisi. Pastikan anda merujuk saluran Prudential Assurance Malaysia Berhad atau Prudential BSN Takaful Berhad yang sepadan dengan dokumen anda. Untuk rawatan terancang, sediakan nama doktor dan hospital sebelum menghubungi penyedia.',
    items: [
      'Adakah hospital dan doktor yang dipilih berada dalam panel bagi pelan saya?',
      'Siapa yang perlu memohon surat jaminan dan bagaimana saya boleh menyemak statusnya?',
      'Apakah anggaran deposit dan bahagian bil yang perlu saya bayar sendiri?',
      'Jika permohonan ditangguhkan, apakah maklumat tambahan yang diperlukan daripada doktor?',
    ],
    outro: 'Catat nama pegawai dan rujukan permohonan. Bawa maklumat itu semasa pendaftaran. Selepas keluar wad, simpan bil terperinci, resit dan surat berkaitan supaya anda boleh menyemak baki bayaran dengan penyedia.',
  },
  etiqa: {
    heading: 'Jika kemalangan melibatkan kereta dan rawatan di hospital',
    intro: 'Satu kejadian mungkin melibatkan lebih daripada satu dokumen Etiqa. Padankan nama penerbit dan jenis perlindungan pada polisi kereta dengan butiran pada kad perubatan. Apabila keadaan selamat, semak urusan berikut.',
    items: [
      'Gunakan saluran bantuan tepi jalan jika kenderaan perlu dipindahkan. Sahkan bengkel tujuan dan caj tunda.',
      'Untuk notis kemalangan kereta, tanya sama ada laporan kepada petugas bantuan sudah direkodkan sebagai notis tuntutan.',
      'Hubungi Claims Careline bagi pertanyaan rawatan. Sahkan cara mendapatkan surat jaminan jika diperlukan.',
    ],
    outro: 'Simpan nombor rujukan berasingan. Jika kedua-dua pihak meminta dokumen asal yang sama, tanya tentang salinan yang diterima sebelum menyerahkannya.',
  },
  'takaful-malaysia': {
    heading: 'Sebelum memilih bengkel untuk tunda',
    intro: 'Jika anda memegang sijil kereta dan motosikal Takaful Malaysia, nyatakan kenderaan yang rosak kepada Tele Bantuan. Berikan lokasi dan nama bengkel pilihan sebelum bersetuju dengan perjalanan.',
    items: [
      'Adakah sijil ini masih mempunyai manfaat tunda untuk kejadian tersebut?',
      'Bagaimana jarak tunda diukur dan berapakah caj untuk perjalanan melebihi had?',
      'Adakah bengkel itu dalam panel dan boleh menerima kenderaan di luar waktu pejabat?',
    ],
    outro: 'Catat destinasi dan kos yang dipersetujui. Jika berlaku kemalangan, uruskan laporan polis dan makluman kepada pengendali mengikut tempoh masing-masing walaupun kereta masih menunggu giliran di bengkel.',
  },
  'berjaya-sompo': {
    heading: 'Jika kenderaan syarikat rosak semasa penghantaran',
    intro: 'Semak nama penginsurans pada nota perlindungan. Jika polisi dikeluarkan oleh Berjaya Sompo, pilih talian bantuan kereta atau komersial yang disenaraikan di atas. Bagi penghantaran dengan motosikal, gunakan talian motosikal.',
    items: [
      'Berikan nombor pendaftaran dan nyatakan sama ada kenderaan masih membawa muatan.',
      'Tanya sama ada muatan perlu dipindahkan sebelum kenderaan boleh ditunda dan siapa yang menguruskan kos tersebut.',
      'Semak dengan pengurus kenderaan syarikat tentang kuasa meluluskan kerja pembaikan dan pilihan bengkel.',
    ],
    outro: 'Jika barang pelanggan turut rosak, maklumkan secara berasingan dan tanya polisi mana yang perlu dirujuk. Simpan rekod serahan kenderaan serta barang yang dikeluarkan daripadanya.',
  },
  msig: {
    heading: 'Jika masalah berlaku dalam perjalanan',
    intro: 'Pilih saluran MSIG berdasarkan bantuan yang diperlukan pada masa itu. Beritahu petugas negara dan lokasi anda supaya arahan yang diberikan sesuai dengan keadaan.',
    items: [
      'Jika kereta rosak, tanya Motor Assist tentang bantuan di lokasi dan pilihan bengkel.',
      'Bagi kecemasan semasa berada di luar negara, berikan Travel Assist nombor polisi perjalanan dan tempat rawatan jika ada.',
      'Jika kereta sewa terlibat, semak juga prosedur syarikat sewaan sebelum mengatur pembaikan.',
    ],
    outro: 'Simpan rujukan panggilan dan tanya saluran untuk menghantar resit serta dokumen sokongan selepas mendapat bantuan.',
  },
  rhi: {
    heading: 'Cara mengenal pasti trak tunda yang dilantik',
    intro: 'Selepas menghubungi bantuan jalan RHB Insurance, minta pengesahan tentang trak dan bengkel yang ditetapkan. Jika sebuah trak tiba sebelum anda menerima pengesahan, hubungi semula talian rasmi dari tempat selamat.',
    items: [
      'Padankan nombor plat trak dan nama syarikat tunda dengan maklumat daripada RHB.',
      'Sahkan destinasi, laluan dan sebarang caj tambahan sebelum kenderaan diangkat.',
      'Keluarkan barang berharga jika selamat. Catat kepada siapa anda menyerahkan kunci dan masa serahan.',
    ],
    outro: 'Minta pengesahan penerimaan dari bengkel. Jika destinasi berubah, semak dengan RHB sama ada bengkel baharu boleh menguruskan tuntutan anda sebelum bersetuju dengan pembaikan.',
  },
  lonpac: {
    heading: 'Jika banjir menjejaskan rumah dan kereta sekali gus',
    intro: 'Jika kedua-dua polisi anda dikeluarkan oleh Lonpac, semak jadual dan sebarang tambahan bagi setiap polisi. Hubungi saluran tuntutan motor untuk kereta dan saluran bukan motor untuk rumah. Minta pengesahan tentang perlindungan banjir bagi setiap harta.',
    items: [
      'Untuk kenderaan, nyatakan lokasi dan keadaan kereta. Tanya sama ada Road Assist boleh mengatur tunda bagi kejadian itu.',
      'Untuk rumah, asingkan kerosakan bangunan daripada kerosakan perabot dan perkakas. Tanya sama ada pemeriksaan diperlukan sebelum kerja pembersihan atau pembaikan.',
      'Bagi kedua-dua urusan, semak tarikh akhir notis dan saluran rasmi untuk menyerahkan dokumen.',
    ],
    outro: 'Ambil gambar hanya apabila selamat. Simpan resit mengikut jenis harta dan tulis nombor rujukan yang sepadan pada setiap salinan supaya mudah mengesan dokumen yang masih diperlukan.',
  },
};
