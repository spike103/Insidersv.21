// src/lib/tennis_matches.js
//
// Wrapper côté client pour appeler l'edge function tennis_matches.
// Inclut un cache mémoire de 5 minutes pour éviter de spammer l'API.

import { supabase } from './supabase.js'

const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes
const cache = new Map() // key = `${from}_${to}_${tour}`

function cacheKey(from, to, tour) {
  return `${from}_${to}_${tour || 'all'}`
}

/**
 * Récupère les matchs de tennis sur une fenêtre temporelle.
 * @param {Object} opts
 * @param {string} opts.from - Date début 'yyyy-mm-dd'
 * @param {string} opts.to   - Date fin   'yyyy-mm-dd'
 * @param {'atp'|'wta'|'all'} opts.tour - Circuit (default 'all')
 * @returns {Promise<{matches: Array, error: string|null}>}
 */
export async function fetchTennisMatches({ from, to, tour = 'all' } = {}) {
  if (!from) {
    const today = new Date().toISOString().slice(0, 10)
    from = today
    to = to || today
  }
  if (!to) to = from

  // Cache
  const key = cacheKey(from, to, tour)
  const cached = cache.get(key)
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { matches: cached.matches, error: null }
  }

  try {
    const { data, error } = await supabase.functions.invoke('tennis_matches', {
      body: { from, to, tour },
    })

    if (error) {
      console.error('[fetchTennisMatches] supabase error:', error)
      return { matches: [], error: error.message || 'Erreur réseau' }
    }
    if (!data?.ok) {
      console.error('[fetchTennisMatches] api error:', data?.error)
      return { matches: [], error: data?.error || 'Erreur API tennis' }
    }

    const matches = data.matches || []

    // Cache la réponse
    cache.set(key, { matches, fetchedAt: Date.now() })

    return { matches, error: null }
  } catch (e) {
    console.error('[fetchTennisMatches] caught:', e)
    return { matches: [], error: e.message || 'Erreur inconnue' }
  }
}

/**
 * Vide le cache (utile pour forcer un refresh).
 */
export function clearTennisCache() {
  cache.clear()
}

/**
 * Helpers pour formater les dates pour l'API.
 */
export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function daysFromNowISO(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Groupe les matchs par jour pour affichage.
 * Retourne [{ date: '2026-04-29', label: "Aujourd'hui", matches: [...] }, ...]
 */
export function groupMatchesByDay(matches) {
  const groups = new Map()
  const today = todayISO()

  for (const m of matches) {
    const date = (m.startTime || '').slice(0, 10)
    if (!groups.has(date)) groups.set(date, [])
    groups.get(date).push(m)
  }

  const sorted = Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]))

  return sorted.map(([date, dayMatches]) => {
    const d = new Date(date)
    const isToday = date === today
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const isTomorrow = date === tomorrow.toISOString().slice(0, 10)

    let label
    if (isToday) label = "Aujourd'hui"
    else if (isTomorrow) label = "Demain"
    else label = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

    return { date, label, matches: dayMatches }
  })
}
