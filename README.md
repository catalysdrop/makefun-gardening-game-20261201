# Taman Embun — Kebun sendiri, panen sendiri

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/catalysdrop/makefun-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/catalysdrop/makefun-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D%2022.18-brightgreen)](https://nodejs.org/en/download)
[![License MIT](https://img.shields.io/badge/License-MIT-blue)](./LICENSE)

Game berkebun 2D orisinal berbahasa Indonesia untuk kompetisi
[Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200)
di make.fun. Main offline di desktop Chrome dari file statis — tanpa build,
tanpa request jaringan.

## Cara main

Cangkul bedengan, tanam benih, siram tiap hari, panen saat matang, lalu jual
panen untuk koin. Satu tahun = 20 hari dalam 4 musim (Semi, Panas, Gugur,
Dingin); hujan membasahi tanah, gulma dan hama muncul tiap hari, dan tanaman
matang yang dibiarkan dua hari akan layu.

| Tombol | Aksi |
| --- | --- |
| 1–8 | Ganti alat: 1 Cangkul, 2 Siram, 3–6 Benih, 7 Panen, 8 Sekop |
| Klik | Pakai alat pada bedengan (klik `+` di slot benih untuk membeli) |
| J | Jual semua panen |
| P / Esc | Jeda |
| M | Suara hidup/mati |
| Spasi | Mulai / main lagi |

Empat tanaman: Wortel (2 hari, 12 koin), Tomat (3 hari, 25 koin), Labu
(4 hari, 45 koin, 1,5× di musim Gugur), Bunga Matahari (2 hari, 18 koin,
1,5× di musim Panas). Tanaman hanya tumbuh di tanah yang basah; musim
Dingin membekukan air siraman.

## Main lokal

```sh
node serve.ts
# buka http://localhost:8080
```

## Menyerahkan (hand-in)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` menyalin `game/` dan `screenshots/` ke direktori output dan menulis
`dossier.json` di sana.

## Screenshot

1. `1-start.jpg` — layar judul di atas kebun hari ke-4
2. `2-play.jpg` — kebun hari ke-7, alat siram di tangan
3. `3-harvest.jpg` — kebun hari ke-12 dengan bedengan siap panen dan inventaris panen penuh
4. `4-end.jpg` — ringkasan akhir tahun pertama

## Lisensi

MIT — lihat [LICENSE](./LICENSE).
