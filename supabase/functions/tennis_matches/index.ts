// supabase/functions/tennis_matches/index.ts
//
// Proxy entre le client Insiders et RapidAPI TennisApi.
// Pourquoi un proxy : la clé RAPIDAPI_KEY ne doit JAMAIS être exposée côté frontend.
// L'edge function lit la clé depuis les secrets Supabase et fait l'appel.
//
// Usage côté client :
//   const matches = await fetchTennisMatches({ from: '2026-04-29', to: '2026-05-05' })
//
// Endpoint : POST /tennis_matches
// Body : { from: 'yyyy-mm-dd', to: 'yyyy-mm-dd', tour: 'atp' | 'wta' | 'all' }
// Réponse : { ok: true, matches: [...] }

const RAPIDAPI_KEY = Deno.env.get('RAPIDAPI_KEY')
const RAPIDAPI_HOST = Deno.env.get('RAPIDAPI_HOST') || 'tennisapi1.p.rapidapi.com'

// CORS headers pour permettre les appels depuis le frontend
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Helpers
function dateRange(from: string, to: string): string[] {
  const dates: string[] = []
  const start = new Date(from)
  const end = new Date(to)
  const cur = new Date(start)
  let safety = 0
  while (cur <= end && safety < 14) {
    dates.push(cur.toISOString().slice(0, 10))
    cur.setDate(cur.getDate() + 1)
    safety++
  }
  return dates
}

async function fetchMatchesForDate(dateISO: string): Promise<any[]> {
  const url = `https://${RAPIDAPI_HOST}/api/tennis/events/${dateISO}`
  try {
    const resp = await fetch(url, {
      headers: {
        'x-rapidapi-key': RAPIDAPI_KEY!,
        'x-rapidapi-host': RAPIDAPI_HOST,
      },
    })
    if (!resp.ok) {
      console.error(`[TennisAPI] ${dateISO}: ${resp.status} ${resp.statusText}`)
      return []
    }
    const data = await resp.json()
    return data.events || data.data || data.results || []
  } catch (e) {
    console.error('[TennisAPI] fetch error:', e)
    return []
  }
}

// Normalise un match brut de l'API en format Insiders
function normalizeMatch(raw: any, dateISO: string): any | null {
  // Différents providers structurent différemment — on essaye plusieurs paths
  const homeTeam = raw.homeTeam || raw.player1 || {}
  const awayTeam = raw.awayTeam || raw.player2 || {}

  const homeName = homeTeam.name || homeTeam.shortName || raw.home || ''
  const awayName = awayTeam.name || awayTeam.shortName || raw.away || ''

  if (!homeName || !awayName) return null

  // Tournament info
  const tournament = raw.tournament || {}
  const tournamentName = tournament.name || tournament.uniqueTournament?.name || raw.competition || 'Tennis'
  const tournamentSlug = tournament.uniqueTournament?.slug || ''

  // Détecte ATP vs WTA depuis le tournoi
  const tournLower = (tournamentName + ' ' + tournamentSlug).toLowerCase()
  let tour: 'atp' | 'wta' | 'unknown' = 'unknown'
  if (tournLower.includes('atp') || tournLower.includes('men')) tour = 'atp'
  else if (tournLower.includes('wta') || tournLower.includes('women')) tour = 'wta'

  // Surface
  const surface = (tournament.uniqueTournament?.groundType || tournament.groundType || raw.surface || '')
    .toLowerCase()
  let surfaceNorm = ''
  if (surface.includes('clay') || surface.includes('terre')) surfaceNorm = 'clay'
  else if (surface.includes('hard') || surface.includes('dur')) surfaceNorm = 'hard'
  else if (surface.includes('grass') || surface.includes('gazon')) surfaceNorm = 'grass'
  else if (surface.includes('indoor') || surface.includes('intérieur')) surfaceNorm = 'indoor'

  // Date/time
  const startTimestamp = raw.startTimestamp ? new Date(raw.startTimestamp * 1000).toISOString()
    : raw.startTime || raw.scheduledTime || `${dateISO}T12:00:00Z`

  // Round
  const round = raw.roundInfo?.name || raw.round?.name || ''

  // Status (pre-match, live, finished)
  const statusRaw = (raw.status?.code || raw.status?.type || raw.status || '').toString().toLowerCase()
  let status: 'scheduled' | 'live' | 'finished' = 'scheduled'
  if (statusRaw.includes('live') || statusRaw.includes('inprogress')) status = 'live'
  else if (statusRaw.includes('finished') || statusRaw.includes('ended')) status = 'finished'

  return {
    id: String(raw.id || raw.matchId || `${dateISO}_${homeName}_${awayName}`),
    home: {
      name: homeName,
      country: homeTeam.country?.alpha2 || homeTeam.country?.name || homeTeam.flag || null,
      ranking: homeTeam.ranking || null,
    },
    away: {
      name: awayName,
      country: awayTeam.country?.alpha2 || awayTeam.country?.name || awayTeam.flag || null,
      ranking: awayTeam.ranking || null,
    },
    tournament: tournamentName,
    round,
    tour,
    surface: surfaceNorm,
    startTime: startTimestamp,
    status,
  }
}

Deno.serve(async (req: Request) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  try {
    const body = await req.json()
    const from: string = body.from || new Date().toISOString().slice(0, 10)
    const to: string = body.to || from
    const tour: string = body.tour || 'all'

    // Sécurité : max 7 jours d'écart pour éviter les abus
    const dates = dateRange(from, to).slice(0, 7)

    // Fetch en parallèle (mais pas plus de 7 dates à la fois)
    const allRaw = await Promise.all(dates.map(d => fetchMatchesForDate(d)))
    const allDates = dates

    const matches: any[] = []
    for (let i = 0; i < allRaw.length; i++) {
      const dateISO = allDates[i]
      for (const raw of allRaw[i]) {
        const normalized = normalizeMatch(raw, dateISO)
        if (!normalized) continue

        // Filtre tour si demandé
        if (tour !== 'all' && normalized.tour !== tour) continue

        // Skip les matchs déjà finis (le user n'en a plus besoin pour parier)
        if (normalized.status === 'finished') continue

        matches.push(normalized)
      }
    }

    // Tri par date/heure ascendante
    matches.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

    return new Response(
      JSON.stringify({
        ok: true,
        count: matches.length,
        matches,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    console.error('[tennis_matches] error:', e)
    return new Response(
      JSON.stringify({ ok: false, error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
