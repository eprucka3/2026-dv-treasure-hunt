# 🎿 Deer Valley Christmas Pixel Quest

A retro 16-bit Mario / Google-Wrapped style pixel-art RPG treasure hunt across **Deer Valley Resort**!

Players start by scanning a QR code on the **Christmas Tree**, ski from run to run discovering each stop's retro monster clip art, battle a custom location-themed pixel boss (complete with custom animated attacks and Jump/Dodge!), and finish **Home Again** with a celebratory *2026 Christmas Ski Wrapped* summary.

---

## 🚀 Quick Deploy to GitHub Pages (3 Minutes)

1. Create a new **public** repository on GitHub (e.g. `deer-valley-quest`).
2. Push this entire folder to `main`:
   ```bash
   cd ~/deer-valley-quest
   git init
   git add .
   git commit -m "Deer Valley Christmas Pixel Quest"
   git branch -M main
   git remote add origin https://github.com/<YOUR-GITHUB-USERNAME>/deer-valley-quest.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` and folder `/ (root)` → **Save**
4. Wait ~60 seconds — your live game will be at:
   `https://<YOUR-GITHUB-USERNAME>.github.io/deer-valley-quest/`

---

## 🖨️ Printing the QR Codes

1. Open **`qr-sheet.html`** (either locally or at `https://<YOUR-USERNAME>.github.io/deer-valley-quest/qr-sheet.html`).
   *(Note: nothing in the game links to `qr-sheet.html`, so players won't stumble into spoilers.)*
2. Paste your live GitHub Pages URL into the top box (it auto-fills if opened from GitHub Pages).
3. Click **Print QR Sheet**! Each card is labeled with where to plant it (Christmas Tree → 10 mountain stops → Home Again) plus its backup secret word.
4. Tip for snowy weather: slip each printed QR card into a small Ziploc baggie or wrap with clear packing tape!

---

## 🎁 Customizing the Final Treasure Reveal

Open `stops.js` and edit `QUEST_CONFIG.finale.treasureMessage` near the top to tell them where the real Christmas gift is hidden at home!

---

## 🔑 Backup Passcode Cheat Sheet (Keep in Your Pocket!)


| Stop | Location | Backup Code | URL Hash |
| :-: | :--- | :--- | :--- |
| **0** | Christmas Tree (Start) | `TREE0` | `#stop=christmas-tree` |
| **1** | Top of Red Cloud | `CLOUD1` | `#stop=red-cloud-74k` |
| **2** | Dragon's Tail | `TAIL2` | `#stop=dragon-tail-9m2` |
| **3** | Top of Orion (Orion the Cat!) | `MEOW3` | `#stop=orion-cat-4p8` |
| **4** | Top of Judge | `GAVEL4` | `#stop=ski-judge-6v3` |
| **5** | Top of Wizard | `MAGIC5` | `#stop=frost-wizard-2n9` |
| **6** | Top of Lady of the Lake | `SWORD6` | `#stop=lady-lake-8c5` |
| **7** | Top of East Village Fireplace (Food!) | `COCOA7` | `#stop=east-lodge-3f7` |
| **8** | Top of Green Monster | `SLIME8` | `#stop=green-monster-5j4` |
| **9** | Top of Rattler | `SNAKE9` | `#stop=snow-rattler-1w6` |
| **10** | Top of Reward | `CHEST10` | `#stop=golden-reward-0z8` |
| **11** | Home (Finale) | `HOME11` | `#stop=home-sweet-home-xmas` |

---

## 🛠️ Testing Locally

Run a local web server:
```bash
cd ~/deer-valley-quest
python3 -m http.server 8000
```
Open `http://localhost:8000` (or `http://localhost:8000/#test` — or **tap the game title 5 times**!) to open the hidden **Quest Master Preview** drawer and jump straight into any boss battle.
