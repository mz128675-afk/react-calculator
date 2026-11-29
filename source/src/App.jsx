import { useEffect, useState } from 'react'

const HISTORY_KEY = 'react-calculator-history'
const MAX_HISTORY = 20
const MAX_DIGITS = 12

const OPERATORS = ['+', '−', '×', '÷']
const DISPLAY_OPERATORS = { '+': '+', '−': '−', '×': '×', '÷': '÷' }

/* ---------- helpers (no eval — the expression is evaluated safely) ---------- */

// Round away float noise like 0.1 + 0.2 = 0.30000000000000004
function cleanNumber(value) {
  if (!Number.isFinite(value)) return null
  if (value !== 0 && Math.abs(value) < 1e-9) return value
  const rounded = Math.round(value * 1e10) / 1e10
  return rounded
}

// Evaluate tokens like ["12", "+", "3", "×", "4"] with real precedence:
// × and ÷ first, then + and −.
function evaluate(tokens) {
  if (tokens.length === 0) return null
  if (tokens.length === 1) return cleanNumber(parseFloat(tokens[0]))

  // First pass: × and ÷
  const firstPass = [parseFloat(tokens[0])]
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i]
    const next = parseFloat(tokens[i + 1])
    if (op === '×') {
      firstPass[firstPass.length - 1] = firstPass[firstPass.length - 1] * next
    } else if (op === '÷') {
      if (next === 0) return 'DIV_ZERO'
      firstPass[firstPass.length - 1] = firstPass[firstPass.length - 1] / next
    } else {
      firstPass.push(op, next)
    }
  }

  // Second pass: + and −
  let result = firstPass[0]
  for (let i = 1; i < firstPass.length; i += 2) {
    const op = firstPass[i]
    const next = firstPass[i + 1]
    if (op === '+') result += next
    else if (op === '−') result -= next
  }
  return cleanNumber(result)
}

// Format a number string for the display: thousands separators, tidy decimals.
function formatDisplay(value) {
  if (value === '' || value === '-') return value === '-' ? '-0' : '0'
  const num = parseFloat(value)
  if (!Number.isFinite(num)) return value
  if (Math.abs(num) >= 1e12 || (Math.abs(num) < 1e-9 && num !== 0)) {
    return num.toExponential(6)
  }
  const [intPart, decPart] = value.split('.')
  const sign = intPart.startsWith('-') ? '-' : ''
  const digits = intPart.replace('-', '')
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return sign + grouped + (decPart !== undefined ? '.' + decPart : '')
}

// Turn a raw result number into the string stored as the current entry.
function resultToString(value) {
  if (value === 'DIV_ZERO') return null
  if (value === null) return null
  const rounded = cleanNumber(value)
  if (rounded === null) return null
  if (Math.abs(rounded) >= 1e12 || (Math.abs(rounded) < 1e-9 && rounded !== 0)) {
    return rounded.toExponential(6)
  }
  return String(rounded)
}

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export default function App() {
  const [current, setCurrent] = useState('0') // number being typed (or the result)
  const [tokens, setTokens] = useState([]) // e.g. ["12", "+", "3", "×"]
  const [lastResult, setLastResult] = useState(false) // true right after "="
  const [lastExpression, setLastExpression] = useState('') // "12 + 3 =" shown after "="
  const [error, setError] = useState(null) // e.g. "Can't divide by 0"
  const [history, setHistory] = useState(loadHistory)
  const [justPressedOp, setJustPressedOp] = useState(false) // operator pressed, no new digits yet

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  }, [history])

  // The small expression line above the big display, e.g. "12 + 3 ×"
  const computedExpression =
    tokens.map((t) => (DISPLAY_OPERATORS[t] ? DISPLAY_OPERATORS[t] : formatDisplay(t))).join(' ') +
    (justPressedOp ? '' : tokens.length > 0 ? ' ' + formatDisplay(current) : '')
  const expressionText = lastResult ? lastExpression : computedExpression

  function resetAll() {
    setCurrent('0')
    setTokens([])
    setLastResult(false)
    setLastExpression('')
    setError(null)
    setJustPressedOp(false)
  }

  function inputDigit(digit) {
    if (error) resetAll()
    if (lastResult) {
      setCurrent(digit)
      setTokens([])
      setLastResult(false)
      setLastExpression('')
      setJustPressedOp(false)
      return
    }
    if (justPressedOp) {
      setCurrent(digit)
      setJustPressedOp(false)
      return
    }
    setCurrent((prev) => {
      const digitsOnly = prev.replace(/[-.]/g, '').length
      if (digitsOnly >= MAX_DIGITS) return prev
      if (prev === '0') return digit
      if (prev === '-0') return '-' + digit
      return prev + digit
    })
  }

  function inputDecimal() {
    if (error) resetAll()
    if (lastResult) {
      setCurrent('0.')
      setTokens([])
      setLastResult(false)
      setLastExpression('')
      setJustPressedOp(false)
      return
    }
    if (justPressedOp) {
      setCurrent('0.')
      setJustPressedOp(false)
      return
    }
    setCurrent((prev) => (prev.includes('.') ? prev : prev + '.'))
  }

  function inputOperator(op) {
    if (error) return
    if (lastResult) {
      setTokens([current, op])
      setLastResult(false)
      setLastExpression('')
      setJustPressedOp(true)
      return
    }
    if (justPressedOp) {
      // Operator pressed twice in a row: replace the last one.
      setTokens((prev) => [...prev.slice(0, -1), op])
      return
    }
    setTokens((prev) => [...prev, current, op])
    setJustPressedOp(true)
  }

  function inputPercent() {
    if (error) return
    // % turns the current number into its hundredth: 50% → 0.5
    const value = parseFloat(current) / 100
    const str = resultToString(value)
    if (str !== null) setCurrent(str)
  }

  function toggleSign() {
    if (error) return
    if (current === '0') return
    setCurrent((prev) => (prev.startsWith('-') ? prev.slice(1) : '-' + prev))
  }

  function backspace() {
    if (error) {
      resetAll()
      return
    }
    if (lastResult) {
      resetAll()
      return
    }
    if (justPressedOp) {
      // Undo the operator press: go back to the number before it.
      const lastNumber = tokens[tokens.length - 2]
      setTokens(tokens.slice(0, -1))
      setCurrent(lastNumber ?? '0')
      setJustPressedOp(false)
      return
    }
    setCurrent((prev) => {
      if (prev.length <= 1 || (prev.length === 2 && prev.startsWith('-'))) return '0'
      return prev.slice(0, -1)
    })
  }

  function calculate() {
    if (error) return
    if (tokens.length === 0) return
    const fullTokens = justPressedOp ? [...tokens] : [...tokens, current]
    if (fullTokens.length < 3) return
    const value = evaluate(fullTokens)
    if (value === 'DIV_ZERO') {
      setError("Can't divide by 0")
      setCurrent('0')
      setTokens([])
      setLastResult(false)
      setJustPressedOp(false)
      return
    }
    const resultStr = resultToString(value)
    if (resultStr === null) {
      setError('Result too large')
      setCurrent('0')
      setTokens([])
      setLastResult(false)
      setJustPressedOp(false)
      return
    }
    const expr = fullTokens
      .map((t) => (DISPLAY_OPERATORS[t] ? DISPLAY_OPERATORS[t] : formatDisplay(t)))
      .join(' ')
    setHistory((prev) => [{ expr, result: formatDisplay(resultStr) }, ...prev].slice(0, MAX_HISTORY))
    setLastExpression(expr + ' =')
    setCurrent(resultStr)
    setTokens([])
    setLastResult(true)
    setJustPressedOp(false)
  }

  function useHistoryItem(item) {
    setCurrent(item.result.replace(/,/g, ''))
    setTokens([])
    setLastResult(true)
    setLastExpression(item.expr + ' =')
    setError(null)
    setJustPressedOp(false)
  }

  // ---------- keyboard support ----------
  useEffect(() => {
    function onKeyDown(e) {
      const key = e.key
      if (/^[0-9]$/.test(key)) {
        inputDigit(key)
      } else if (key === '.') {
        inputDecimal()
      } else if (key === '+') {
        inputOperator('+')
      } else if (key === '-') {
        inputOperator('−')
      } else if (key === '*') {
        inputOperator('×')
      } else if (key === '/') {
        e.preventDefault() // stop the browser's quick-find
        inputOperator('÷')
      } else if (key === '%') {
        inputPercent()
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault()
        calculate()
      } else if (key === 'Escape' || key.toLowerCase() === 'c') {
        resetAll()
      } else if (key === 'Backspace') {
        backspace()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const displayValue = error ?? formatDisplay(current)

  return (
    <div className="page">
      <header className="header">
        <h1>React Calculator</h1>
        <p className="subtitle">
          Project #13 — Mirza Zubair&apos;s GitHub Portfolio · React 19 + Vite
        </p>
      </header>

      <main className="layout">
        <section className="calculator" aria-label="Calculator">
          <div className="display">
            <div className="expression">{error ? 'Error' : expressionText || ' '}</div>
            <div className="result" data-testid="display">
              {displayValue}
            </div>
          </div>

          <div className="keys">
            <button className="key key-clear" onClick={resetAll} aria-label="Clear all">
              C
            </button>
            <button className="key key-util" onClick={backspace} aria-label="Backspace">
              ⌫
            </button>
            <button className="key key-util" onClick={inputPercent} aria-label="Percent">
              %
            </button>
            <button className="key key-op" onClick={() => inputOperator('÷')} aria-label="Divide">
              ÷
            </button>

            <button className="key" onClick={() => inputDigit('7')}>7</button>
            <button className="key" onClick={() => inputDigit('8')}>8</button>
            <button className="key" onClick={() => inputDigit('9')}>9</button>
            <button className="key key-op" onClick={() => inputOperator('×')} aria-label="Multiply">
              ×
            </button>

            <button className="key" onClick={() => inputDigit('4')}>4</button>
            <button className="key" onClick={() => inputDigit('5')}>5</button>
            <button className="key" onClick={() => inputDigit('6')}>6</button>
            <button className="key key-op" onClick={() => inputOperator('−')} aria-label="Subtract">
              −
            </button>

            <button className="key" onClick={() => inputDigit('1')}>1</button>
            <button className="key" onClick={() => inputDigit('2')}>2</button>
            <button className="key" onClick={() => inputDigit('3')}>3</button>
            <button className="key key-op" onClick={() => inputOperator('+')} aria-label="Add">
              +
            </button>

            <button className="key" onClick={toggleSign} aria-label="Toggle sign">
              ±
            </button>
            <button className="key" onClick={() => inputDigit('0')}>0</button>
            <button className="key" onClick={inputDecimal} aria-label="Decimal point">
              .
            </button>
            <button className="key key-equals" onClick={calculate} aria-label="Equals">
              =
            </button>
          </div>

          <p className="hint">
            ⌨️ Keyboard works too — type digits and + − * /, Enter for =, Esc to clear.
          </p>
        </section>

        <aside className="history" aria-label="Calculation history">
          <div className="history-head">
            <h2>History</h2>
            {history.length > 0 && (
              <button className="history-clear" onClick={() => setHistory([])}>
                Clear
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="history-empty">
              No calculations yet. Your recent calculations will appear here — click one to
              use its result again.
            </p>
          ) : (
            <ul className="history-list">
              {history.map((item, i) => (
                <li key={i}>
                  <button className="history-item" onClick={() => useHistoryItem(item)}>
                    <span className="history-expr">{item.expr} =</span>
                    <span className="history-result">{item.result}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>

      <footer className="footer">
        Built with React 19 + Vite · + − × ÷ % · keyboard support · history saved in your
        browser
      </footer>
    </div>
  )
}
