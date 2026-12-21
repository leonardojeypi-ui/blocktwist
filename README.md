# Blocktwist

Blocktwist is a browser puzzle inspired by block-placement games. Fit tetromino-style pieces onto an 8x8 board, complete rows or columns, and fill the Gravity meter to rotate and settle every block toward a new edge.

## Play

Open `index.html` in a browser, or serve the repository locally:

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Controls

- Drag a piece onto the grid.
- On touch devices, hold and drag a piece.
- Tap **Gravity Shift** when the meter reaches 100%.
- Use **New game** to restart.

## Twist mechanic

Every cleared line fills the Gravity meter. A full meter unlocks **Gravity Shift**: the board rotates 90 degrees, blocks fall toward the new edge, and full rows or columns clear automatically.
