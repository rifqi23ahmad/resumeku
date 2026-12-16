const SAMPLE = {
  name: "Rifqi Ahmad",
  role: "Frontend Developer",
  email: "rifqi@example.com",
  phone: "+62 812 3456 7890",
  city: "Jakarta",
  link: "linkedin.com/in/rifqiahmad",
  summary:
    "Frontend developer dengan 4 tahun pengalaman membangun aplikasi web berbasis React dan TypeScript. Fokus pada performa, aksesibilitas, dan pengalaman pengguna.",
  skills: "JavaScript, TypeScript, React, Next.js, Figma, Git",
  template: "harvard",
  exp: [
    {
      title: "Frontend Developer",
      org: "PT Teknologi Nusantara",
      start: "2023-02",
      end: "",
      desc: "Memimpin rewrite dashboard internal ke React, memangkas waktu muat 60%.\nMentor untuk 3 developer junior, dua di antaranya naik jadi mid-level."
    },
    {
      title: "Web Developer",
      org: "Studio Kreatif Cendekia",
      start: "2021-07",
      end: "2023-01",
      desc: "Membangun 12 situs klien dengan skor Lighthouse rata-rata 95.\nMenyusun komponen bersama yang memotong waktu pengerjaan proyek baru sekitar 30%."
    }
  ],
  edu: [
    { title: "S1 Teknik Informatika", org: "Universitas Indonesia", start: "2017-08", end: "2021-06", desc: "" }
  ]
};

export function sampleResume() {
  return JSON.parse(JSON.stringify(SAMPLE));
}
