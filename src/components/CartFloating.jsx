import React from 'react'
import Icon from './Icon.jsx'
import { useApp } from '../contexts/AppContext.jsx'

// ============================================================
// CartFloating — bouton sticky en bas qui mène au panier
// Visible uniquement si cart.length > 0
// ============================================================
export default function CartFloating({ onClick }) {
  const { cart } = useApp()
  if (!cart || cart.length === 0) return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 'calc(72px + env(safe-area-inset-bottom))', // au-dessus de la BottomNav
        left: 16,
        right: 16,
        zIndex: 30,
        pointerEvents: 'auto',
      }}
    >
      <button
        onClick={onClick}
        className="w-full"
        style={{
          padding: '14px 18px',
          borderRadius: 16,
          background: 'var(--blue-500)',
          color: 'white',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          fontFamily: 'Archivo Black, sans-serif',
          boxShadow: '0 8px 32px rgba(41,98,255,0.4)',
        }}
      >
        <div className="flex items-center gap-3">
          <div style={{
            width: 28, height: 28,
            borderRadius: 8,
            background: 'rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13,
            fontWeight: 900,
          }}>
            {cart.length}
          </div>
          <span style={{ fontSize: 14, fontWeight: 900, letterSpacing: '0.05em' }}>
            {cart.length > 1 ? 'sélections' : 'sélection'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 13, fontWeight: 800, opacity: 0.95 }}>
            Voir le panier
          </span>
          <Icon name="chevron_right" size={14} color="white" />
        </div>
      </button>
    </div>
  )
}
