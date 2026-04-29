import React, { useEffect, useState, useMemo } from 'react'
import Icon from './Icon.jsx'
import MatchCard from './MatchCard.jsx'
import BetOptionsSheet from './BetOptionsSheet.jsx'
import { fetchTennisMatches, todayISO, daysFromNowISO, groupMatchesByDay } from '../lib/tennis_matches.js'

// ============================================================
// MatchPicker — onglet "Depuis match" du wizard
// Filtres temporel (Aujourd'hui / Demain / 7 jours)
// Filtre tour (ATP / WTA / Tous)
// Liste des matchs groupés par jour, en cards
// Tap sur une card → ouvre le BottomSheet des options de pari
// ============================================================
export default function MatchPicker() {
  const [windowDays, setWindowDays] = useState('today') // 'today' | 'tomorrow' | 'week'
  const [tour, setTour] = useState('all')                // 'all' | 'atp' | 'wta'
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pickedMatch, setPickedMatch] = useState(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError(null)
      let from, to
      if (windowDays === 'today') {
        from = todayISO()
        to = todayISO()
      } else if (windowDays === 'tomorrow') {
        from = daysFromNowISO(1)
        to = daysFromNowISO(1)
      } else {
        from = todayISO()
        to = daysFromNowISO(6)
      }
      const { matches: fetched, error: err } = await fetchTennisMatches({ from, to, tour })
      if (cancelled) return
      if (err) setError(err)
      setMatches(fetched)
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [windowDays, tour])

  const grouped = useMemo(() => groupMatchesByDay(matches), [matches])

  return (
    <>
      {/* Filtres temporels */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-3 -mx-1 px-1">
        <FilterChip active={windowDays === 'today'} onClick={() => setWindowDays('today')}>
          Aujourd'hui
        </FilterChip>
        <FilterChip active={windowDays === 'tomorrow'} onClick={() => setWindowDays('tomorrow')}>
          Demain
        </FilterChip>
        <FilterChip active={windowDays === 'week'} onClick={() => setWindowDays('week')}>
          7 jours
        </FilterChip>
      </div>

      {/* Filtres tour */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-5 -mx-1 px-1">
        <FilterChip active={tour === 'all'} onClick={() => setTour('all')}>
          Tous
        </FilterChip>
        <FilterChip active={tour === 'atp'} onClick={() => setTour('atp')}>
          ATP
        </FilterChip>
        <FilterChip active={tour === 'wta'} onClick={() => setTour('wta')}>
          WTA
        </FilterChip>
      </div>

      {/* États */}
      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} />}
      {!loading && !error && matches.length === 0 && <EmptyState />}

      {/* Liste */}
      {!loading && !error && grouped.map(group => (
        <div key={group.date} className="mb-5">
          <div className="micro mb-2" style={{
            color: 'var(--blue-500)',
            fontWeight: 800,
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
          }}>
            {group.label}
          </div>
          <div className="space-y-2">
            {group.matches.map(m => (
              <MatchCard key={m.id} match={m} onClick={() => setPickedMatch(m)} />
            ))}
          </div>
        </div>
      ))}

      {/* Bottom sheet options de pari */}
      {pickedMatch && (
        <BetOptionsSheet
          match={pickedMatch}
          onClose={() => setPickedMatch(null)}
        />
      )}
    </>
  )
}

function FilterChip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`chip flex-shrink-0 ${active ? 'active' : ''}`}
    >
      {children}
    </button>
  )
}

function LoadingState() {
  return (
    <div className="flex justify-center py-8">
      <div className="animate-spin" style={{
        width: 24, height: 24, borderRadius: '50%',
        border: '2px solid var(--ink-600)',
        borderTopColor: 'var(--blue-500)',
      }} />
    </div>
  )
}

function ErrorState({ message }) {
  return (
    <div className="card p-6 text-center">
      <div style={{
        width: 48, height: 48,
        margin: '0 auto 12px',
        borderRadius: 12,
        background: 'rgba(239,68,68,0.12)',
        border: '1px solid rgba(239,68,68,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name="alert" size={22} color="red" />
      </div>
      <h3 className="h3 mb-1">Impossible de charger les matchs</h3>
      <p className="caption" style={{ fontSize: 12 }}>{message}</p>
      <p className="caption mt-2" style={{ fontSize: 11 }}>
        Tu peux quand même ajouter ton pari via l'onglet "Manuel".
      </p>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="card p-6 text-center">
      <div style={{
        width: 48, height: 48,
        margin: '0 auto 12px',
        borderRadius: 12,
        background: 'var(--ink-700)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name="calendar" size={22} color="muted" />
      </div>
      <h3 className="h3 mb-1">Aucun match prévu</h3>
      <p className="caption" style={{ fontSize: 12 }}>
        Pas de match sur cette période et ce circuit.
      </p>
    </div>
  )
}
