// Level definitions: names, time limits, and where each difference hides.
// Coordinates are in panel space (560 x 420). paint.js draws both panels from
// the same scene; the right panel flips exactly these seven details.

export const PANEL_W = 560;
export const PANEL_H = 420;

export const LEVELS = [
  {
    id: "warung-senja",
    name: "1 · Warung Senja",
    place: "Warung kopi saat matahari turun",
    seconds: 120,
    differences: [
      { x: 472, y: 60, r: 40, label: "Matahari kehilangan sinarnya" },
      { x: 280, y: 118, r: 34, label: "Lentera tengah padam" },
      { x: 394, y: 210, r: 38, label: "Tirai jendela tertutup" },
      { x: 138, y: 196, r: 34, label: "Jarum jam menunjukkan jam lain" },
      { x: 206, y: 284, r: 34, label: "Teko berubah warna" },
      { x: 470, y: 240, r: 36, label: "Bintang di papan menu berkurang" },
      { x: 96, y: 332, r: 40, label: "Kucing oranye pergi" },
    ],
  },
  {
    id: "pasar-pagi",
    name: "2 · Pasar Pagi",
    place: "Lapak sayur dan buah di pagi hari",
    seconds: 105,
    differences: [
      { x: 84, y: 74, r: 38, label: "Awan kecil hilang" },
      { x: 258, y: 117, r: 36, label: "Bendera lapak berubah warna" },
      { x: 452, y: 162, r: 38, label: "Payung lapak tertutup" },
      { x: 150, y: 262, r: 36, label: "Jeruk di keranjang berkurang" },
      { x: 340, y: 258, r: 44, label: "Timbangan kehilangan beban" },
      { x: 486, y: 308, r: 38, label: "Ayam di kandang menghadap arah lain" },
      { x: 98, y: 356, r: 38, label: "Sepeda kehilangan keranjangnya" },
    ],
  },
  {
    id: "kamar-kos",
    name: "3 · Kamar Kos Malam",
    place: "Kamar kecil, lampu belajar, dan jendela berbintang",
    seconds: 90,
    differences: [
      { x: 452, y: 84, r: 40, label: "Bulan menjadi sabit" },
      { x: 132, y: 96, r: 36, label: "Poster roket kehilangan bintangnya" },
      { x: 286, y: 156, r: 36, label: "Lampu gantung berubah warna" },
      { x: 96, y: 282, r: 38, label: "Bantal bergaris berubah polos" },
      { x: 338, y: 300, r: 36, label: "Cangkir di meja hilang" },
      { x: 498, y: 256, r: 38, label: "Buku di rak berubah urutan warna" },
      { x: 196, y: 368, r: 40, label: "Kucing tidur membuka mata" },
    ],
  },
];
