import React from 'react'
import Icon from './Icon.jsx'

// Mapping country code → flag emoji (pour cards de match)
function flagFor(country) {
  if (!country) return null
  const code = country.toUpperCase()
  if (code.length !== 2) return null
  const offset = 127397
  return String.fromCodePoint(...code.split('').map(c => c.charCodeAt(0) + offset))
}

const SURFACE_COLORS = {
  clay: { bg: 'rgba(234,88,12,0.12)', border: 'rgba(234,88,12,0.4)', label: '#fb923c', text: 'Terre' },
  hard: { bg: 'rgba(41,98,255,0.12)', border: 'rgba(41,98,255,0.4)', label: '#5b83ff', text: 'Dur' },
  grass: { bg: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.4)', label: '#4ade80', text: 'Gazon' },
  indoor: { bg: 'rgba(115,115,115,0.18)', border: 'rgba(115,115,115,0.4)', label: '#a3a3a3', text: 'Indoor' },
}

// ============================================================
// MatchCard — card visuelle d'un match
// Utilisée dans MatchPicker et potentiellement ailleurs (Tennis, etc.)
// ============================================================
export default function MatchCard({ match, onClick }) {
  const startTime = match.startTime ? new Date(match.startTime) : null
  const timeLabel = startTime
    ? startTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : '--:--'

  const surface = SURFACE_COLORS[match.surface] || null
  const homeFlag = flagFor(match.home?.country)
  const awayFlag = flagFor(match.away?.country)

  return (
    <button
      onClick={onClick}
      className="card w-full p-3 text-left flex flex-col gap-2"
      style={{
        cursor: 'pointer',
        background: 'var(--ink-800)',
        border: '1px solid var(--ink-600)',
      }}
    >
      {/* Header : tournoi + round + heure + tour pill + surface pill */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="micro" style={{
            color: 'var(--fg-3)',
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            fontSize: 10,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {match.tournament}
            {match.round && ` · ${match.round}`}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {match.tour && match.tour !== 'unknown' && (
            <span style={{
              padding: '2px 6px',
              borderRadius: 4,
              fontSize: 9,
              fontWeight: 900,
              fontFamily: 'Archivo Black, sans-serif',
              letterSpacing: '0.1em',
              background: match.tour === 'wta' ? 'rgba(236,72,153,0.18)' : 'rgba(41,98,255,0.18)',
              color: match.tour === 'wta' ? '#f472b6' : '#5b83ff',
            }}>
              {match.tour.toUpperCase()}
            </span>
          )}
          {surface && (
            <span style={{
              padding: '2px 6px',
              borderRadius: 4,
              fontSize: 9,
              fontWeight: 800,
              background: surface.bg,
              border: `1px solid ${surface.border}`,
              color: surface.label,
              letterSpacing: '0.05em',
            }}>
              {surface.text}
            </span>
          )}
        </div>
      </div>

      {/* Body : joueur 1 vs joueur 2 + heure */}
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            {homeFlag && <span style={{ fontSize: 14 }}>{homeFlag}</span>}
            <span style={{
              fontSize: 14,
              fontWeight: 700,
              color: 'var(--fg-1)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {match.home.name}
            </span>
            {match.home.ranking && (
              <span style={{ fontSize: 10, color: 'var(--fg-3)', fontWeight: 600 }}>
                #{match.home.ranking}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            {awayFlag && <span style={{ fontSize: 14 }}>{awayFlag}</span>}
            <span style={{
              fontSize: 14,
              fontWeight: 700,
              color: 'var(--fg-1)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {match.away.name}
            </span>
            {match.away.ranking && (
              <span style={{ fontSize: 10, color: 'var(--fg-3)', fontWeight: 600 }}>
                #{match.away.ranking}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <div style={{
            fontSize: 14,
            fontWeight: 900,
            fontFamily: 'Archivo Black, sans-serif',
            color: match.status === 'live' ? 'var(--loss-500)' : 'var(--fg-2)',
          }}>
            {match.status === 'live' ? 'LIVE' : timeLabel}
          </div>
          <Icon name="chevron_right" size={14} color="muted" />
        </div>
      </div>
    </button>
  )
}
