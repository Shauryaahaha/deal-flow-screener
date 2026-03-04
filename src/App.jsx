import { useState } from 'react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, Cell
} from 'recharts'

// ─── Scoring Engine ───────────────────────────────────────────────
const SECTORS = [
  'B2B SaaS', 'FinTech', 'D2C / Consumer', 'HealthTech',
  'EdTech', 'AgriTech', 'DeepTech / AI', 'CleanTech',
  'Logistics / Supply Chain', 'Enterprise Software', 'Other'
]

const STAGES = ['Pre-Seed', 'Seed', 'Pre-Series A', 'Series A']

const KAE_BENCHMARKS = {
  'B2B SaaS':        { market: 85, traction: 72, team: 78, product: 80, competition: 65 },
  'FinTech':         { market: 90, traction: 68, team: 75, product: 74, competition: 55 },
  'D2C / Consumer':  { market: 70, traction: 80, team: 65, product: 70, competition: 50 },
  'DeepTech / AI':   { market: 88, traction: 60, team: 85, product: 88, competition: 72 },
  'Enterprise Software': { market: 82, traction: 70, team: 76, product: 79, competition: 63 },
}

function scoreStartup(data) {
  const {
    sector, stage, foundingYear, teamSize,
    arr, growthRate, marketSize, priorFounding,
    productLive, patentOrIP, competitorCount
  } = data

  const currentYear = 2025
  const age = currentYear - parseInt(foundingYear || currentYear)

  // Market Score (0-100)
  let market = 0
  if (marketSize === 'large') market = 90
  else if (marketSize === 'medium') market = 65
  else market = 35
  if (sector === 'DeepTech / AI' || sector === 'FinTech') market = Math.min(100, market + 8)

  // Traction Score (0-100)
  let traction = 0
  const arrNum = parseFloat(arr) || 0
  if (arrNum >= 100) traction = 95
  else if (arrNum >= 50) traction = 82
  else if (arrNum >= 10) traction = 65
  else if (arrNum >= 1) traction = 45
  else if (productLive === 'yes') traction = 28
  else traction = 10
  const growthNum = parseFloat(growthRate) || 0
  if (growthNum >= 100) traction = Math.min(100, traction + 15)
  else if (growthNum >= 50) traction = Math.min(100, traction + 8)

  // Team Score (0-100)
  let team = 50
  if (priorFounding === 'yes') team += 22
  const teamNum = parseInt(teamSize) || 1
  if (teamNum >= 10) team = Math.min(100, team + 15)
  else if (teamNum >= 5) team = Math.min(100, team + 8)
  if (age <= 1) team = Math.min(100, team + 5)

  // Product Score (0-100)
  let product = 30
  if (productLive === 'yes') product += 30
  if (patentOrIP === 'yes') product += 20
  if (arrNum > 0) product += 15
  product = Math.min(100, product + (sector === 'DeepTech / AI' ? 5 : 0))

  // Competition Score (0-100) — higher = less competitive = better
  let competition = 70
  const compNum = parseInt(competitorCount) || 0
  if (compNum === 0) competition = 90
  else if (compNum <= 3) competition = 75
  else if (compNum <= 8) competition = 55
  else competition = 35
  if (stage === 'Pre-Seed' || stage === 'Seed') competition = Math.min(100, competition + 5)

  const scores = { market, traction, team, product, competition }
  const total = Math.round((market * 0.25 + traction * 0.3 + team * 0.2 + product * 0.15 + competition * 0.1))

  let verdict = ''
  let verdictColor = ''
  let verdictDetail = ''
  if (total >= 75) {
    verdict = 'STRONG PASS'
    verdictColor = '#2ecf8a'
    verdictDetail = 'High conviction opportunity. Recommend proceeding to partner review and due diligence.'
  } else if (total >= 60) {
    verdict = 'CONDITIONAL PASS'
    verdictColor = '#c9a84c'
    verdictDetail = 'Promising signals with gaps. Revisit after traction milestones or team additions.'
  } else if (total >= 45) {
    verdict = 'WATCH'
    verdictColor = '#f0a94a'
    verdictDetail = 'Too early or mixed signals. Add to watchlist for follow-up in 6 months.'
  } else {
    verdict = 'PASS'
    verdictColor = '#f05e5e'
    verdictDetail = 'Does not meet current investment criteria. Key gaps identified below.'
  }

  return { scores, total, verdict, verdictColor, verdictDetail }
}

// ─── Sub-components ───────────────────────────────────────────────
function ScoreBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
        <span style={{ fontSize: '12px', color: '#9099aa', fontFamily: 'IBM Plex Mono', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{label}</span>
        <span style={{ fontSize: '13px', fontFamily: 'IBM Plex Mono', fontWeight: 500, color }}>{value}</span>
      </div>
      <div style={{ height: '4px', background: '#1e2230', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${value}%`, background: color,
          borderRadius: '2px',
          transition: 'width 1.2s cubic-bezier(0.4,0,0.2,1)',
          boxShadow: `0 0 8px ${color}60`
        }} />
      </div>
    </div>
  )
}

function InputField({ label, children, hint }) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <label style={{
        display: 'block', marginBottom: '7px',
        fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase',
        color: '#6b7080', fontFamily: 'IBM Plex Mono'
      }}>{label}</label>
      {children}
      {hint && <p style={{ marginTop: '5px', fontSize: '11px', color: '#4a5060' }}>{hint}</p>}
    </div>
  )
}

const inputStyle = {
  width: '100%', padding: '10px 14px',
  background: '#0e1018', border: '1px solid #1e2230',
  borderRadius: '6px', color: '#e8e4d9', fontSize: '14px',
  outline: 'none', transition: 'border-color 0.2s',
  appearance: 'none', WebkitAppearance: 'none'
}

function SelectInput({ value, onChange, options, placeholder }) {
  return (
    <div style={{ position: 'relative' }}>
      <select
        value={value} onChange={e => onChange(e.target.value)}
        style={{ ...inputStyle, cursor: 'pointer', paddingRight: '36px' }}
        onFocus={e => e.target.style.borderColor = '#c9a84c'}
        onBlur={e => e.target.style.borderColor = '#1e2230'}
      >
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <span style={{
        position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
        color: '#6b7080', pointerEvents: 'none', fontSize: '12px'
      }}>▾</span>
    </div>
  )
}

function TextInput({ value, onChange, placeholder, type = 'text' }) {
  return (
    <input
      type={type} value={value} placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      style={inputStyle}
      onFocus={e => e.target.style.borderColor = '#c9a84c'}
      onBlur={e => e.target.style.borderColor = '#1e2230'}
    />
  )
}

function RadioGroup({ value, onChange, options }) {
  return (
    <div style={{ display: 'flex', gap: '10px' }}>
      {options.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          style={{
            flex: 1, padding: '9px', borderRadius: '6px', fontSize: '13px', cursor: 'pointer',
            border: value === o.value ? '1px solid #c9a84c' : '1px solid #1e2230',
            background: value === o.value ? 'rgba(201,168,76,0.1)' : '#0e1018',
            color: value === o.value ? '#c9a84c' : '#6b7080',
            transition: 'all 0.2s'
          }}
        >{o.label}</button>
      ))}
    </div>
  )
}

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#0e1018', border: '1px solid #1e2230',
        borderRadius: '6px', padding: '8px 12px',
        fontSize: '12px', fontFamily: 'IBM Plex Mono', color: '#e8e4d9'
      }}>
        <div>{payload[0].payload.subject}</div>
        <div style={{ color: '#c9a84c', marginTop: '3px' }}>{payload[0].value} / 100</div>
      </div>
    )
  }
  return null
}

// ─── Main App ─────────────────────────────────────────────────────
export default function App() {
  const [form, setForm] = useState({
    startupName: '', sector: '', stage: '', foundingYear: '',
    teamSize: '', arr: '', growthRate: '', marketSize: '',
    priorFounding: '', productLive: '', patentOrIP: '', competitorCount: ''
  })
  const [result, setResult] = useState(null)
  const [screened, setScreened] = useState(false)

  const set = (key) => (val) => setForm(f => ({ ...f, [key]: val }))

  const canSubmit = form.sector && form.stage && form.foundingYear &&
    form.marketSize && form.priorFounding && form.productLive

  function handleScreen() {
    if (!canSubmit) return
    const r = scoreStartup(form)
    setResult(r)
    setScreened(true)
    setTimeout(() => {
      document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  function handleReset() {
    setForm({
      startupName: '', sector: '', stage: '', foundingYear: '',
      teamSize: '', arr: '', growthRate: '', marketSize: '',
      priorFounding: '', productLive: '', patentOrIP: '', competitorCount: ''
    })
    setResult(null)
    setScreened(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const radarData = result ? [
    { subject: 'Market', value: result.scores.market },
    { subject: 'Traction', value: result.scores.traction },
    { subject: 'Team', value: result.scores.team },
    { subject: 'Product', value: result.scores.product },
    { subject: 'Competition', value: result.scores.competition },
  ] : []

  const barData = result ? [
    { name: 'Market', score: result.scores.market, weight: '25%' },
    { name: 'Traction', score: result.scores.traction, weight: '30%' },
    { name: 'Team', score: result.scores.team, weight: '20%' },
    { name: 'Product', score: result.scores.product, weight: '15%' },
    { name: 'Competition', score: result.scores.competition, weight: '10%' },
  ] : []

  const barColors = ['#c9a84c', '#2ecf8a', '#7b8fff', '#f0a94a', '#f05e5e']

  const benchmark = result && form.sector && KAE_BENCHMARKS[form.sector]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>

      {/* Header */}
      <header style={{
        borderBottom: '1px solid #1e2230',
        padding: '0 clamp(16px, 5vw, 60px)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '64px',
        background: 'rgba(7,8,13,0.95)',
        position: 'sticky', top: 0, zIndex: 50,
        backdropFilter: 'blur(12px)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '6px',
            background: 'linear-gradient(135deg, #c9a84c, #8a6d2f)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '16px', fontWeight: 700, color: '#07080d',
            fontFamily: 'DM Serif Display'
          }}>K</div>
          <div>
            <div style={{ fontFamily: 'DM Serif Display', fontSize: '15px', letterSpacing: '0.02em', color: '#e8e4d9' }}>
              Deal Flow Screener
            </div>
            <div style={{ fontSize: '10px', color: '#4a5060', fontFamily: 'IBM Plex Mono', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Kae Capital · Investment Research
            </div>
          </div>
        </div>
        <div style={{
          fontSize: '11px', fontFamily: 'IBM Plex Mono', color: '#4a5060',
          letterSpacing: '0.06em', textTransform: 'uppercase'
        }}>
          Pre-Seed → Pre-Series A
        </div>
      </header>

      {/* Hero */}
      <div style={{
        padding: 'clamp(40px, 6vw, 80px) clamp(16px, 5vw, 60px) 0',
        maxWidth: '1100px', margin: '0 auto'
      }}>
        <div style={{ marginBottom: '48px' }}>
          <div style={{
            display: 'inline-block', padding: '4px 12px', borderRadius: '4px',
            border: '1px solid #2a2010', background: 'rgba(201,168,76,0.06)',
            fontSize: '11px', fontFamily: 'IBM Plex Mono', color: '#8a6d2f',
            letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '20px'
          }}>
            Investment Screening Tool
          </div>
          <h1 style={{
            fontFamily: 'DM Serif Display', fontSize: 'clamp(32px, 5vw, 52px)',
            fontWeight: 400, lineHeight: 1.1, color: '#e8e4d9',
            maxWidth: '640px', marginBottom: '16px'
          }}>
            Screen a startup in<br />
            <span style={{ color: '#c9a84c', fontStyle: 'italic' }}>under 2 minutes.</span>
          </h1>
          <p style={{
            color: '#6b7080', fontSize: '15px', maxWidth: '480px', lineHeight: 1.7
          }}>
            Input key signals and get an investment scorecard across market,
            traction, team, product, and competition — benchmarked against
            Kae Capital's portfolio criteria.
          </p>
        </div>

        {/* Form + Results layout */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: screened ? '1fr 1fr' : '1fr',
          gap: '32px',
          alignItems: 'start',
          transition: 'all 0.5s'
        }}>

          {/* ─── FORM ─── */}
          <div style={{
            background: '#0e1018', border: '1px solid #1e2230',
            borderRadius: '12px', padding: '32px',
          }}>
            <h2 style={{
              fontFamily: 'DM Serif Display', fontSize: '20px', color: '#e8e4d9',
              marginBottom: '28px', paddingBottom: '16px', borderBottom: '1px solid #1a1d28'
            }}>
              Startup Details
            </h2>

            <InputField label="Startup Name" hint="Optional — for memo output">
              <TextInput value={form.startupName} onChange={set('startupName')} placeholder="e.g. Razorpay, Dukaan..." />
            </InputField>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <InputField label="Sector">
                <SelectInput value={form.sector} onChange={set('sector')} options={SECTORS} placeholder="Select sector" />
              </InputField>
              <InputField label="Stage">
                <SelectInput value={form.stage} onChange={set('stage')} options={STAGES} placeholder="Select stage" />
              </InputField>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <InputField label="Founding Year">
                <TextInput value={form.foundingYear} onChange={set('foundingYear')} placeholder="e.g. 2022" type="number" />
              </InputField>
              <InputField label="Team Size">
                <TextInput value={form.teamSize} onChange={set('teamSize')} placeholder="e.g. 8" type="number" />
              </InputField>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <InputField label="ARR (₹ Lakhs)" hint="0 if pre-revenue">
                <TextInput value={form.arr} onChange={set('arr')} placeholder="e.g. 60" type="number" />
              </InputField>
              <InputField label="MoM Growth (%)" hint="Last 3 month avg">
                <TextInput value={form.growthRate} onChange={set('growthRate')} placeholder="e.g. 25" type="number" />
              </InputField>
            </div>

            <InputField label="Total Addressable Market">
              <RadioGroup value={form.marketSize} onChange={set('marketSize')} options={[
                { label: 'Large (>$1B)', value: 'large' },
                { label: 'Medium ($100M–$1B)', value: 'medium' },
                { label: 'Small (<$100M)', value: 'small' }
              ]} />
            </InputField>

            <InputField label="No. of Direct Competitors">
              <TextInput value={form.competitorCount} onChange={set('competitorCount')} placeholder="e.g. 4" type="number" />
            </InputField>

            <InputField label="Prior Founded a Startup?">
              <RadioGroup value={form.priorFounding} onChange={set('priorFounding')} options={[
                { label: 'Yes', value: 'yes' },
                { label: 'No', value: 'no' }
              ]} />
            </InputField>

            <InputField label="Product Live / Launched?">
              <RadioGroup value={form.productLive} onChange={set('productLive')} options={[
                { label: 'Yes', value: 'yes' },
                { label: 'No', value: 'no' }
              ]} />
            </InputField>

            <InputField label="Patent or Proprietary IP?">
              <RadioGroup value={form.patentOrIP} onChange={set('patentOrIP')} options={[
                { label: 'Yes', value: 'yes' },
                { label: 'No', value: 'no' },
                { label: 'In Progress', value: 'wip' }
              ]} />
            </InputField>

            <button
              onClick={handleScreen}
              disabled={!canSubmit}
              style={{
                width: '100%', padding: '14px', marginTop: '8px',
                borderRadius: '8px', fontSize: '14px', fontWeight: 600,
                cursor: canSubmit ? 'pointer' : 'not-allowed',
                background: canSubmit ? 'linear-gradient(135deg, #c9a84c, #a07830)' : '#1a1d28',
                color: canSubmit ? '#07080d' : '#3a3d50',
                border: 'none', transition: 'all 0.2s',
                letterSpacing: '0.04em',
                boxShadow: canSubmit ? '0 4px 20px rgba(201,168,76,0.25)' : 'none'
              }}
            >
              {canSubmit ? '→ Run Investment Screen' : 'Fill required fields to continue'}
            </button>
          </div>

          {/* ─── RESULTS ─── */}
          {screened && result && (
            <div id="results" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* Verdict Card */}
              <div style={{
                background: '#0e1018', border: `1px solid ${result.verdictColor}30`,
                borderRadius: '12px', padding: '28px',
                boxShadow: `0 0 40px ${result.verdictColor}15`
              }}>
                <div style={{ fontSize: '11px', fontFamily: 'IBM Plex Mono', color: '#4a5060', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>
                  Investment Verdict
                </div>
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  marginBottom: '16px'
                }}>
                  <div style={{
                    fontFamily: 'DM Serif Display', fontSize: '28px',
                    color: result.verdictColor, letterSpacing: '0.02em'
                  }}>
                    {result.verdict}
                  </div>
                  <div style={{
                    fontFamily: 'IBM Plex Mono', fontSize: '36px',
                    fontWeight: 500, color: result.verdictColor
                  }}>
                    {result.total}
                    <span style={{ fontSize: '16px', color: '#4a5060' }}>/100</span>
                  </div>
                </div>
                <p style={{ fontSize: '13px', color: '#9099aa', lineHeight: 1.6 }}>
                  {result.verdictDetail}
                </p>
                {form.startupName && (
                  <div style={{
                    marginTop: '16px', padding: '10px 14px',
                    background: 'rgba(255,255,255,0.03)', borderRadius: '6px',
                    fontSize: '12px', fontFamily: 'IBM Plex Mono', color: '#6b7080'
                  }}>
                    Company: <span style={{ color: '#e8e4d9' }}>{form.startupName}</span>
                    &nbsp;·&nbsp; Stage: <span style={{ color: '#e8e4d9' }}>{form.stage}</span>
                    &nbsp;·&nbsp; Sector: <span style={{ color: '#e8e4d9' }}>{form.sector}</span>
                  </div>
                )}
              </div>

              {/* Score Breakdown */}
              <div style={{
                background: '#0e1018', border: '1px solid #1e2230',
                borderRadius: '12px', padding: '28px'
              }}>
                <div style={{ fontSize: '11px', fontFamily: 'IBM Plex Mono', color: '#4a5060', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '20px' }}>
                  Score Breakdown
                </div>
                <ScoreBar label="Traction (30%)" value={result.scores.traction} color="#2ecf8a" />
                <ScoreBar label="Market Size (25%)" value={result.scores.market} color="#c9a84c" />
                <ScoreBar label="Team (20%)" value={result.scores.team} color="#7b8fff" />
                <ScoreBar label="Product (15%)" value={result.scores.product} color="#f0a94a" />
                <ScoreBar label="Competition (10%)" value={result.scores.competition} color="#f05e5e" />
              </div>

              {/* Radar Chart */}
              <div style={{
                background: '#0e1018', border: '1px solid #1e2230',
                borderRadius: '12px', padding: '28px'
              }}>
                <div style={{ fontSize: '11px', fontFamily: 'IBM Plex Mono', color: '#4a5060', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '16px' }}>
                  Signal Radar
                </div>
                <ResponsiveContainer width="100%" height={240}>
                  <RadarChart data={radarData} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
                    <PolarGrid stroke="#1e2230" />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{ fill: '#6b7080', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Radar
                      dataKey="value" stroke="#c9a84c" fill="#c9a84c"
                      fillOpacity={0.15} strokeWidth={2}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Bar Chart */}
              <div style={{
                background: '#0e1018', border: '1px solid #1e2230',
                borderRadius: '12px', padding: '28px'
              }}>
                <div style={{ fontSize: '11px', fontFamily: 'IBM Plex Mono', color: '#4a5060', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '16px' }}>
                  Criteria Scores
                </div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={barData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                    <XAxis dataKey="name" tick={{ fill: '#6b7080', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#4a5060', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: '#0e1018', border: '1px solid #1e2230', borderRadius: '6px', fontFamily: 'IBM Plex Mono', fontSize: '12px' }}
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    />
                    <Bar dataKey="score" radius={[3, 3, 0, 0]}>
                      {barData.map((_, i) => <Cell key={i} fill={barColors[i]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Benchmark comparison */}
              {benchmark && (
                <div style={{
                  background: '#0e1018', border: '1px solid #1e2230',
                  borderRadius: '12px', padding: '28px'
                }}>
                  <div style={{ fontSize: '11px', fontFamily: 'IBM Plex Mono', color: '#4a5060', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '16px' }}>
                    vs. Kae Portfolio Avg · {form.sector}
                  </div>
                  {Object.entries(result.scores).map(([key, val], i) => {
                    const bval = benchmark[key] || 0
                    const diff = val - bval
                    const label = { market: 'Market', traction: 'Traction', team: 'Team', product: 'Product', competition: 'Competition' }[key]
                    return (
                      <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                        <span style={{ fontSize: '11px', fontFamily: 'IBM Plex Mono', color: '#6b7080', width: '90px' }}>{label}</span>
                        <span style={{ fontSize: '13px', fontFamily: 'IBM Plex Mono', color: '#e8e4d9', width: '36px' }}>{val}</span>
                        <span style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono', color: '#3a3d50' }}>vs {bval}</span>
                        <span style={{
                          fontSize: '11px', fontFamily: 'IBM Plex Mono',
                          color: diff >= 0 ? '#2ecf8a' : '#f05e5e',
                          marginLeft: 'auto'
                        }}>
                          {diff >= 0 ? '▲' : '▼'} {Math.abs(diff)} pts
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Reset */}
              <button
                onClick={handleReset}
                style={{
                  width: '100%', padding: '12px', borderRadius: '8px',
                  fontSize: '13px', cursor: 'pointer',
                  background: 'transparent', color: '#4a5060',
                  border: '1px solid #1e2230', transition: 'all 0.2s',
                  fontFamily: 'IBM Plex Mono', letterSpacing: '0.05em'
                }}
                onMouseOver={e => { e.target.style.borderColor = '#3a3d50'; e.target.style.color = '#9099aa' }}
                onMouseOut={e => { e.target.style.borderColor = '#1e2230'; e.target.style.color = '#4a5060' }}
              >
                ← Screen Another Startup
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          marginTop: '80px', paddingTop: '24px', paddingBottom: '40px',
          borderTop: '1px solid #1e2230',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexWrap: 'wrap', gap: '12px'
        }}>
          <span style={{ fontSize: '12px', color: '#3a3d50', fontFamily: 'IBM Plex Mono' }}>
            Kae Capital · Deal Flow Screener · Research Intern Tool
          </span>
          <span style={{ fontSize: '12px', color: '#2a2d3a', fontFamily: 'IBM Plex Mono' }}>
            Scoring model v1.0 · Pre-Seed to Pre-Series A · Indian Market
          </span>
        </div>
      </div>
    </div>
  )
}
