import React, { useState } from 'react'
import Icon from './Icon.jsx'
import { useApp } from '../contexts/AppContext.jsx'

// ============================================================
// BetOptionsSheet — bottom sheet qui s'ouvre quand on tape sur un match
// Liste les options de pari (types) groupées par catégorie
// Pour chaque option, [+] pour ajouter au panier
// ============================================================
export default function BetOptionsSheet({ match, onClose }) {
  const { addToCart, cart } = useApp()
  const [feedback, setFeedback] = useState(null)

  const handleAdd = (betType, betLabel) => {
    const selection = {
      tennisMatchId: match.id,
      sport: 'tennis',
      players: [match.home.name, match.away.name],
      tournament: match.tournament,
      surface: match.surface || null,
      tour: match.tour || null,
      betType,
      betLabel,
      date: match.startTime ? match.startTime.slice(0, 10) : null,
      startTime: match.startTime,
    }
    const res = addToCart(selection)
    if (res.ok) {
      setFeedback({ kind: 'success', text: 'Ajouté au panier' })
    } else {
      setFeedback({ kind: 'error', text: res.error })
    }
    setTimeout(() => setFeedback(null), 2000)
  }

  const isInCart = (betType, betLabel) =>
    cart.some(c =>
      c.tennisMatchId === match.id
      && c.betType === betType
      && c.betLabel === betLabel
    )

  // Catalogue des types de paris pour le tennis
  const categories = [
    {
      title: 'VAINQUEUR',
      options: [
        { type: 'ml_p1', label: `${match.home.name} vainqueur` },
        { type: 'ml_p2', label: `${match.away.name} vainqueur` },
      ],
    },
    {
      title: 'NOMBRE DE SETS',
      options: [
        { type: 'sets_p1_2', label: `${match.home.name} en 2 sets` },
        { type: 'sets_p1_3', label: `${match.home.name} en 3 sets` },
        { type: 'sets_p2_2', label: `${match.away.name} en 2 sets` },
        { type: 'sets_p2_3', label: `${match.away.name} en 3 sets` },
      ],
    },
    {
      title: 'TOTAL DE JEUX',
      options: [
        { type: 'total_over_215', label: 'Plus de 21,5 jeux' },
        { type: 'total_under_215', label: 'Moins de 21,5 jeux' },
        { type: 'total_over_225', label: 'Plus de 22,5 jeux' },
        { type: 'total_under_225', label: 'Moins de 22,5 jeux' },
      ],
    },
    {
      title: 'HANDICAP DE JEUX',
      options: [
        { type: 'handicap_p1_-3.5', label: `${match.home.name} -3,5 jeux` },
        { type: 'handicap_p1_+3.5', label: `${match.home.name} +3,5 jeux` },
        { type: 'handicap_p2_-3.5', label: `${match.away.name} -3,5 jeux` },
        { type: 'handicap_p2_+3.5', label: `${match.away.name} +3,5 jeux` },
      ],
    },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
      />

      {/* Sheet */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full animate-slide-up"
        style={{
          background: 'var(--ink-900)',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          maxHeight: '85vh',
          overflowY: 'auto',
          borderTop: '1px solid var(--ink-600)',
        }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div style={{
            width: 36, height: 4, borderRadius: 999, background: 'var(--ink-600)',
          }} />
        </div>

        {/* Header */}
        <div className="px-5 pt-2 pb-4" style={{
          borderBottom: '1px solid var(--ink-700)',
          position: 'sticky',
          top: 0,
          background: 'var(--ink-900)',
          zIndex: 1,
        }}>
          <div className="micro" style={{
            color: 'var(--blue-500)',
            fontWeight: 800,
            letterSpacing: '0.15em',
            fontSize: 10,
            marginBottom: 4,
          }}>
            {match.tournament}{match.round ? ` · ${match.round}` : ''}
          </div>
          <h2 style={{
            fontSize: 18,
            fontWeight: 900,
            fontFamily: 'Archivo Black, sans-serif',
            fontStyle: 'italic',
            color: 'white',
            lineHeight: 1.2,
          }}>
            {match.home.name} <span style={{ color: 'var(--fg-3)', fontStyle: 'normal' }}>vs</span> {match.away.name}
          </h2>
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: 12, right: 16,
              width: 32, height: 32,
              borderRadius: 999,
              background: 'var(--ink-700)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
            aria-label="Fermer"
          >
            <Icon name="close" size={14} color="white" />
          </button>
        </div>

        {/* Feedback */}
        {feedback && (
          <div className="px-5 pt-3">
            <div className="card p-2" style={{
              background: feedback.kind === 'success' ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
              borderColor: feedback.kind === 'success' ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)',
              color: feedback.kind === 'success' ? 'var(--win-500)' : 'var(--loss-500)',
              fontSize: 12,
              fontWeight: 700,
              textAlign: 'center',
            }}>
              {feedback.text}
            </div>
          </div>
        )}

        {/* Catégories */}
        <div className="px-5 py-4 space-y-5">
          {categories.map(cat => (
            <div key={cat.title}>
              <h3 className="micro mb-2" style={{
                color: 'var(--fg-3)',
                fontWeight: 800,
                letterSpacing: '0.15em',
                fontSize: 10,
              }}>
                {cat.title}
              </h3>
              <div className="space-y-1.5">
                {cat.options.map(opt => {
                  const inCart = isInCart(opt.type, opt.label)
                  return (
                    <button
                      key={opt.type}
                      onClick={() => !inCart && handleAdd(opt.type, opt.label)}
                      disabled={inCart}
                      className="card w-full p-3 flex items-center justify-between"
                      style={{
                        cursor: inCart ? 'default' : 'pointer',
                        background: inCart ? 'rgba(34,197,94,0.08)' : 'var(--ink-800)',
                        borderColor: inCart ? 'rgba(34,197,94,0.4)' : 'var(--ink-600)',
                      }}
                    >
                      <span style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: inCart ? 'var(--win-500)' : 'var(--fg-1)',
                        textAlign: 'left',
                      }}>
                        {opt.label}
                      </span>
                      <span style={{
                        width: 28, height: 28,
                        borderRadius: 999,
                        background: inCart ? 'var(--win-500)' : 'var(--blue-500)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        {inCart ? (
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M 5 12 l 5 5 l 9 -10" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                            <path d="M 12 5 v 14 M 5 12 h 14" />
                          </svg>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
