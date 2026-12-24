# 🎿 2026 Deer Valley Christmas Pixel Quest

A pixel-art RPG treasure hunt across Deer Valley Resort!

Players will follow the QR code clues at each location. This will launch a pixel
boss battle at the current location, then reward with a clue to the next
location. The final location includes celebratory art and a summary.

---

## Setup

1. Deploy page from **Settings -> Pages**

2. Set up QR codes from [`qr-sheet.html`](https://eprucka3.github.io/2026-dv-treasure-hunt/qr-sheet.html).

---

## Customization 

Each location's message is set at `stops.js`.

---

## Passcodes

Passcodes may be used to skip to a location without scanning the QR code.


| Stop | Location (Battle) | Next Monster Screen | Backup Code | URL Hash |
| :-: | :--- | :--- | :--- | :--- |
| **0** | [Christmas Tree](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=christmas-tree) | | | `#stop=christmas-tree` |
| **1** | [Top of Red Cloud](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=red-cloud-74k) | [Clue #1](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=1) | `CLOUD1` | `#stop=red-cloud-74k` |
| **2** | [Dragon's Tail](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=dragon-tail-9m2) | [Clue #2](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=2) | `TAIL2` | `#stop=dragon-tail-9m2` |
| **3** | [Top of Orion](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=orion-cat-4p8) | [Clue #3](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=3) | `MEOW3` | `#stop=orion-cat-4p8` |
| **4** | [Top of Judge](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=ski-judge-6v3) | [Clue #4](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=4) | `GAVEL4` | `#stop=ski-judge-6v3` |
| **5** | [Top of Wizard](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=frost-wizard-2n9) | [Clue #5](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=5) | `MAGIC5` | `#stop=frost-wizard-2n9` |
| **6** | [Top of Green Monster](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=green-monster-5j4) | [Clue #6](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=6) | `SLIME6` | `#stop=green-monster-5j4` |
| **7** | [East Village Lodge](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=east-lodge-3f7) | [Clue #7](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=7) | `COCOA7` | `#stop=east-lodge-3f7` |
| **8** | [Top of Lady of the Lake](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=lady-lake-8c5) | [Clue #8](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=8) | `SWORD8` | `#stop=lady-lake-8c5` |
| **9** | [Top of Rattler](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=snow-rattler-1w6) | [Clue #9](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=9) | `SNAKE9` | `#stop=snow-rattler-1w6` |
| **10** | [Top of Reward](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=golden-reward-0z8) | [Clue #10](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=10) | `CHEST10` | `#stop=golden-reward-0z8` |
| **11** | [Home](https://eprucka3.github.io/2026-dv-treasure-hunt/#stop=home-sweet-home-xmas) | [Final Clue](https://eprucka3.github.io/2026-dv-treasure-hunt/#clue=11) | `HOME11` | `#stop=home-sweet-home-xmas` |

---

## Testing Locally

Run a local web server:
```bash
cd ~/2026-dv-treasure-hunt
python3 -m http.server 8000
```
Open `http://localhost:8000` (or `http://localhost:8000/#test` — or **tap the game title 5 times**!) to open the hidden **Quest Master Preview** drawer and jump straight into any location.
