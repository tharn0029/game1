
Cipher Cards — Web Prototype
===========================

What this is
- A tiny playable prototype that demonstrates the core gameplay loop:
  - 4x4 board of colored tiles
  - Click a tile to select it
  - Assign cards to three ordered deck slots (cards operate on the selected tile/row/block)
  - Apply the deck to transform the board; goal is to make all tiles the same color

Files
- index.html: main HTML file
- style.css: UI styling
- main.js: Phaser game + UI logic
- README (this file)

How to run (recommended)
1) Unzip the package and open a terminal in the folder.
2) Run a simple local server (recommended so browsers allow all features):
   - Python 3: `python -m http.server 8000`
   - Node (serve): `npx serve .`
3) Open http://localhost:8000 in your browser.

Notes
- This is a small demo focusing on the core loop only. No persistence, backend, or monetization integrated.
- If you like the mechanics, we can iterate: add seeded daily puzzles, a card economy, leaderboards, and polish, then port to Unity later.
