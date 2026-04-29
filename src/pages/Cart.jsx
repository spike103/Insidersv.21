import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import TopBar from '../components/TopBar.jsx'
import Icon from '../components/Icon.jsx'
import { useApp } from '../contexts/AppContext.jsx'

// ============================================================
// PAGE CART — validation finale des paris
// Le user choisit Simple (= N paris séparés) ou Combiné (= 1 pari combiné)
// Pour chaque sélection : input cote
// Pour le pari final : input mise
// Calcul gains potentiels en live
// Bouton "Valider mes paris" → insert dans table bets
// ============================================================
export default function Cart() {
  const navigate = useNavigate()
  const { cart, removeFromCart, updateCartItem, clearCart, addBet, user } = useApp()
  const [mode, setMode] = useState('simple') // 'simple' | 'combined'
  const [stake, setStake] = useState('') // utilisé uniquement en mode combiné
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  // Calculs
  const validItems = cart.filter(i => Number(i.odd) > 1)
  const allValid = cart.length > 0 && cart.every(i => Number(i.odd) > 1)

  // Cote combinée = produit des cotes
  const combinedOdd = useMemo(() => {
    if (!allValid) return null
    return cart.reduce((acc, i) => acc * Number(i.odd), 1)
  }, [cart, allValid])

  // Gains potentiels totaux
  const totalPotential = useMemo(() => {
    if (mode === 'combined') {
      const s = Number(stake) || 0
      const o = combinedOdd || 0
      return s > 0 && o > 0 ? s * o : 0
    } else {
      // Simple : somme des stake * odd de chaque pari
      return cart.reduce((sum, i) => {
        const s = Number(i.stake) || 0
        const o = Number(i.odd) || 0
        return sum + (s > 0 && o > 1 ? s * o : 0)
      }, 0)
    }
  }, [cart, mode, stake, combinedOdd])

  const totalStake = useMemo(() => {
    if (mode === 'combined') return Number(stake) || 0
    return cart.reduce((sum, i) => sum + (Number(i.stake) || 0), 0)
  }, [cart, mode, stake])

  if (cart.length === 0) {
    return (
      <>
        <TopBar showBack title="Panier" backTo="/add-bet" />
        <div className="px-5 pt-4">
          <div className="card p-8 text-center">
            <div style={{
              width: 56, height: 56,
              margin: '0 auto 16px',
              borderRadius: 16,
              background: 'var(--ink-700)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="add" size={26} color="muted" />
            </div>
            <h3 className="h3 mb-1">Panier vide</h3>
            <p className="body" style={{ fontSize: 13 }}>
              Reviens sélectionner un match pour commencer.
            </p>
            <button
              onClick={() => navigate('/add-bet')}
              className="btn-primary mt-4"
              style={{ fontSize: 13 }}
            >
              Choisir un match
            </button>
          </div>
        </div>
      </>
    )
  }

  const handleSubmit = async () => {
    if (submitting) return

    // Validation
    if (!allValid) {
      setError('Renseigne une cote (>1.00) pour chaque sélection.')
      return
    }
    if (mode === 'simple') {
      const allHaveStake = cart.every(i => Number(i.stake) > 0)
      if (!allHaveStake) {
        setError('Renseigne une mise pour chaque sélection.')
        return
      }
    } else {
      if (!Number(stake) || Number(stake) <= 0) {
        setError('Renseigne une mise pour le combiné.')
        return
      }
    }
    setError(null)
    setSubmitting(true)

    try {
      if (mode === 'simple') {
        // Crée 1 pari par sélection
        for (const item of cart) {
          await addBet({
            sport: item.sport || 'tennis',
            mode: 'simple',
            tournament: item.tournament,
            surface: item.surface,
            tour: item.tour,
            stake: Number(item.stake),
            odd: Number(item.odd),
            status: 'pending',
            date: item.date || new Date().toISOString().slice(0, 10),
            data: {
              players: item.players,
              betType: item.betType,
              betLabel: item.betLabel,
            },
            tennis_match_id: item.tennisMatchId,
            source: 'match',
          })
        }
      } else {
        // Crée 1 pari combiné
        await addBet({
          sport: 'tennis',
          mode: 'combine',
          stake: Number(stake),
          odd: combinedOdd,
          status: 'pending',
          date: new Date().toISOString().slice(0, 10),
          data: {
            selections: cart.map(i => ({
              tennisMatchId: i.tennisMatchId,
              players: i.players,
              tournament: i.tournament,
              surface: i.surface,
              tour: i.tour,
              betType: i.betType,
              betLabel: i.betLabel,
              odd: Number(i.odd),
              date: i.date,
            })),
          },
          source: 'match',
        })
      }

      clearCart()
      navigate('/')
    } catch (e) {
      console.error('[cart submit]', e)
      setError(e.message || 'Erreur lors de la validation')
      setSubmitting(false)
    }
  }

  const currency = user?.currency || '€'

  return (
    <>
      <TopBar showBack title="Panier" backTo="/add-bet" />
      <div className="px-5 pt-2 pb-32">
        {/* Mode toggle (visible si > 1 sélection) */}
        {cart.length > 1 && (
          <div className="segmented mb-4">
            <button
              onClick={() => setMode('simple')}
              className={`seg-btn ${mode === 'simple' ? 'active' : ''}`}
            >
              {cart.length} simples
            </button>
            <button
              onClick={() => setMode('combined')}
              className={`seg-btn ${mode === 'combined' ? 'active' : ''}`}
            >
              Combiné
            </button>
          </div>
        )}

        {/* Sélections */}
        <div className="space-y-2 mb-4">
          {cart.map(item => (
            <SelectionCard
              key={item.id}
              item={item}
              mode={mode}
              currency={currency}
              onUpdate={(patch) => updateCartItem(item.id, patch)}
              onRemove={() => removeFromCart(item.id)}
            />
          ))}
        </div>

        {/* Récap combiné */}
        {mode === 'combined' && (
          <div className="card p-4 mb-4" style={{
            background: 'rgba(41,98,255,0.08)',
            borderColor: 'rgba(41,98,255,0.3)',
          }}>
            <div className="flex items-center justify-between mb-3">
              <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--fg-3)', letterSpacing: '0.1em' }}>
                COTE COMBINÉE
              </span>
              <span style={{
                fontSize: 22,
                fontWeight: 900,
                fontFamily: 'Archivo Black, sans-serif',
                color: 'var(--blue-500)',
              }}>
                {combinedOdd ? combinedOdd.toFixed(2) : '—'}
              </span>
            </div>

            <label className="caption" style={{ fontSize: 11, fontWeight: 700, marginBottom: 4, display: 'block' }}>
              Mise totale ({currency})
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="1"
              min="0"
              value={stake}
              onChange={(e) => setStake(e.target.value)}
              placeholder="0"
              className="input w-full"
              style={{ fontSize: 18, fontFamily: 'Archivo Black, sans-serif' }}
            />
          </div>
        )}

        {/* Erreur */}
        {error && (
          <div className="card p-3 mb-3" style={{
            background: 'rgba(239,68,68,0.12)',
            borderColor: 'rgba(239,68,68,0.4)',
            color: 'var(--loss-500)',
            fontSize: 13,
            fontWeight: 700,
          }}>
            {error}
          </div>
        )}
      </div>

      {/* Footer sticky */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0, right: 0,
        background: 'var(--ink-900)',
        borderTop: '1px solid var(--ink-700)',
        padding: '14px 16px calc(14px + env(safe-area-inset-bottom))',
        zIndex: 40,
      }}>
        <div className="flex items-center justify-between mb-2">
          <span style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 700 }}>
            Mise totale
          </span>
          <span style={{ fontSize: 14, fontWeight: 900, fontFamily: 'Archivo Black, sans-serif' }}>
            {totalStake.toFixed(2)} {currency}
          </span>
        </div>
        <div className="flex items-center justify-between mb-3">
          <span style={{ fontSize: 12, color: 'var(--fg-3)', fontWeight: 700 }}>
            Gains potentiels
          </span>
          <span style={{
            fontSize: 18,
            fontWeight: 900,
            fontFamily: 'Archivo Black, sans-serif',
            color: 'var(--win-500)',
          }}>
            {totalPotential.toFixed(2)} {currency}
          </span>
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting || cart.length === 0}
          className="btn-primary w-full"
          style={{
            fontSize: 14,
            fontWeight: 900,
            fontFamily: 'Archivo Black, sans-serif',
            letterSpacing: '0.05em',
            opacity: submitting ? 0.6 : 1,
          }}
        >
          {submitting ? 'Validation…' : `Valider ${mode === 'combined' ? 'le combiné' : (cart.length > 1 ? `${cart.length} paris` : 'le pari')}`}
        </button>
      </div>
    </>
  )
}

// ============================================================
// SelectionCard — une ligne de sélection dans le panier
// ============================================================
function SelectionCard({ item, mode, currency, onUpdate, onRemove }) {
  return (
    <div className="card p-3" style={{ background: 'var(--ink-800)' }}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <div className="micro" style={{
            fontSize: 9,
            color: 'var(--fg-3)',
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            marginBottom: 2,
          }}>
            {item.tournament}
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fg-1)' }}>
            {item.players?.[0]} vs {item.players?.[1]}
          </div>
          <div style={{
            fontSize: 12,
            color: 'var(--blue-500)',
            fontWeight: 700,
            marginTop: 2,
          }}>
            {item.betLabel}
          </div>
        </div>
        <button
          onClick={onRemove}
          aria-label="Retirer"
          style={{
            width: 26, height: 26,
            borderRadius: 999,
            background: 'var(--ink-700)',
            border: 'none',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon name="close" size={12} color="muted" />
        </button>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="caption" style={{ fontSize: 10, fontWeight: 700, display: 'block', marginBottom: 2 }}>
            Cote
          </label>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="1.01"
            value={item.odd ?? ''}
            onChange={(e) => onUpdate({ odd: e.target.value })}
            placeholder="1.00"
            className="input w-full"
            style={{ fontSize: 14, fontWeight: 800 }}
          />
        </div>
        {mode === 'simple' && (
          <div className="flex-1">
            <label className="caption" style={{ fontSize: 10, fontWeight: 700, display: 'block', marginBottom: 2 }}>
              Mise ({currency})
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="1"
              min="0"
              value={item.stake ?? ''}
              onChange={(e) => onUpdate({ stake: e.target.value })}
              placeholder="0"
              className="input w-full"
              style={{ fontSize: 14, fontWeight: 800 }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
