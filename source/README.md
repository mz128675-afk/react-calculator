# React Calculator

A full calculator built with **React 19 + Vite** — Project #13 in Mirza Zubair's GitHub portfolio.

## What it does

- **Full operations** — add (+), subtract (−), multiply (×), divide (÷), percent (%) and sign toggle (±)
- **Real maths, not `eval()`** — the expression is evaluated safely in code, with proper precedence (× and ÷ before + and −), so `2 + 3 × 4 = 14`
- **Keyboard support** — type digits and `+ − * /`, `Enter` for `=`, `Esc` to clear, `Backspace` to delete
- **Calculation history** — every calculation is saved (in localStorage, newest first); click any entry to reuse its result; clear history with one tap
- **Smart display** — thousands separators (1,234,567), float-noise fix (`0.1 + 0.2 = 0.3`), divide-by-zero shows "Can't divide by 0" instead of crashing
- **Clear (C) and backspace (⌫)** — including undoing an operator press
- Clean, responsive dark design — calculator and history side by side on desktop, stacked on mobile

## Tech used

- React 19 (hooks: `useState`, `useEffect`)
- Vite
- Plain CSS (no framework)
- Browser `localStorage` for the calculation history

## How to run

```bash
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.

To build the production version:

```bash
npm run build
npm run preview
```

## Files

- `src/App.jsx` — the whole app (calculator logic, safe evaluator, keyboard support, history)
- `src/index.css` — all styling
- `src/main.jsx` — React entry point
