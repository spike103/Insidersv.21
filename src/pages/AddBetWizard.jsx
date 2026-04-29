import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TopBar from '../components/TopBar.jsx'
import Icon from '../components/Icon.jsx'
import { useApp } from '../contexts/AppContext.jsx'
import AddBet from './AddBet.jsx'
import MatchPicker from '../components/MatchPicker.jsx'
import CartFloating from '../components/CartFloating.jsx'

// ============================================================
// WIZARD D'AJOUT DE PARI
// 2 onglets :
//   - "Depuis match"  : cards de matchs ATP/WTA, ajout au panier
//   - "Manuel"        : ancien formulaire AddBet (toujours là pour foot/basket)
// Le panier flottant en bas mène à /add-bet/cart
// ============================================================
export default function AddBetWizard() {
  const navigate = useNavigate()
  const { cart } = useApp()
  const [tab, setTab] = useState('match') // 'match' | 'manual'

  return (
    <>
      <TopBar showBack title="Nouveau pari" backTo="/" />
      <div className="px-5 pt-2" style={{ paddingBottom: cart.length > 0 ? 100 : 28 }}>
        {/* TABS */}
        <div className="segmented mb-5">
          <button
            onClick={() => setTab('match')}
            className={`seg-btn ${tab === 'match' ? 'active' : ''}`}
          >
            Depuis match
          </button>
          <button
            onClick={() => setTab('manual')}
            className={`seg-btn ${tab === 'manual' ? 'active' : ''}`}
          >
            Manuel
          </button>
        </div>

        {tab === 'match' ? <MatchPicker /> : <ManualTab />}
      </div>

      {/* Panier flottant — visible si > 0 sélections */}
      {cart.length > 0 && tab === 'match' && (
        <CartFloating onClick={() => navigate('/add-bet/cart')} />
      )}
    </>
  )
}

// L'onglet Manuel = AddBet classique
// On désactive son TopBar (sinon double TopBar) en passant un prop
function ManualTab() {
  return (
    <div style={{ marginTop: -8 }}>
      <AddBet embedded />
    </div>
  )
}
