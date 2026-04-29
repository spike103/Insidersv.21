# 📐 INSIDERS — Architecture Phase 2

> Document de référence pour les 3 grosses features à venir.
> À valider entièrement avant de commencer le code.

---

## 🎯 Vue d'ensemble

3 grosses features qui transforment Insiders d'un **tracker** en un **coach intelligent** :

1. **Système de paniers de paris** (style Winamax/Betclic)
2. **Chatbot Insiders** (LLM avec contexte profil + match)
3. **Stratégies personnalisées avec hard limits** (rentabilité par contrainte)

Chaque feature peut être livrée indépendamment.

---

## 📦 FEATURE 1 — Système de paniers de paris

### Objectif

Remplacer (en partie) la saisie manuelle de paris par une expérience visuelle où le user voit les matchs disponibles, clique pour ouvrir les options, sélectionne, ajoute au panier, valide à la fin. Permet aussi les **combinés multi-matchs**.

### Décisions validées
- ✅ Coexistence avec l'AddBet manuel (Q1 = B)
- ✅ Plan light : pas d'affichage de cotes externes, le user entre lui-même la cote (Q2)

### Flow utilisateur

```
1. User tape sur [+] BottomNav
   ↓
2. Écran "Nouveau pari" avec 2 onglets :
   ┌────────────────────────┐
   │  Depuis un match  │ Manuel │
   └────────────────────────┘
   ↓
3a. Onglet "Depuis un match" :
    - Cards de matchs ATP/WTA des 7 prochains jours
    - Filtres : Aujourd'hui · Demain · Cette semaine
    - Filtres : ATP · WTA · Tournoi spécifique
    - Tap sur un match → ouvre le panel des options
   ↓
4. Panel des options (overlay bottom sheet) :
    ┌────────────────────────┐
    │ ALCARAZ vs SINNER       │
    │ ATP Madrid · 1/4 finale│
    ├────────────────────────┤
    │ VAINQUEUR              │
    │ • Alcaraz       [+]    │
    │ • Sinner        [+]    │
    │                        │
    │ NOMBRE DE SETS         │
    │ • 2 sets        [+]    │
    │ • 3 sets        [+]    │
    │                        │
    │ SCORE EXACT            │
    │ • 2-0 Alcaraz   [+]    │
    │ • 2-1 Alcaraz   [+]    │
    │ ... (etc)              │
    └────────────────────────┘
   ↓
5. Chaque [+] cliqué = ajouté au panier (mini badge en bas)
   ↓
6. Panier flottant en bas (toujours visible) :
   ┌──────────────────────────────────┐
   │ 🛒 3 sélections · Voir le panier →│
   └──────────────────────────────────┘
   ↓
7. Tap panier → écran panier :
    - Liste des sélections (modifiables/supprimables)
    - Mode : Simple (3 paris séparés) ou Combiné (1 pari combiné)
    - Pour chaque sélection : input cote (ex: 2.30)
    - Pour le pari final : input mise
    - Calcul automatique des gains potentiels
    - Bouton "Valider mes paris"
   ↓
8. Validation → insertion dans table bets
```

### Architecture technique

#### Nouveaux fichiers
- `src/pages/AddBetWizard.jsx` — l'orchestrateur (tabs + state du panier)
- `src/components/MatchCard.jsx` — la card visuelle d'un match
- `src/components/BetOptionsPanel.jsx` — bottom sheet des options de pari
- `src/components/CartFloating.jsx` — panier flottant en bas
- `src/pages/Cart.jsx` — écran panier complet
- `src/lib/tennis_matches.js` — wrapper de l'API tennis pour récupérer la liste

#### Modifs existantes
- `BottomNav.jsx` : le [+] navigate vers `/add-bet` (au lieu d'AddBet directement)
- `App.jsx` : routes `/add-bet`, `/add-bet/cart`
- `AppContext.jsx` : nouveau state `cart` avec `cartItems` (les sélections en attente)

#### Flow API tennis
```javascript
// Au mount de l'onglet "Depuis un match" :
const matches = await fetchUpcomingTennisMatches({
  from: today,
  to: today + 7days,
  tour: 'all' // 'atp' | 'wta' | 'all'
})
// Cache 5 min côté client (les matchs ne bougent pas si vite)
```

#### Modèle de données du panier (state local)
```javascript
{
  cartItems: [
    {
      id: 'temp_xyz',
      matchId: 'tennisapi_12345',  // pour pouvoir lier au resultat plus tard
      sport: 'tennis',
      players: ['Alcaraz', 'Sinner'],
      tournament: 'ATP Madrid',
      surface: 'Clay',
      betType: 'ml_p1',           // moneyline player 1
      betLabel: 'Alcaraz vainqueur',
      odd: null,                   // user va le saisir
      stake: null,                 // user va le saisir
      date: '2026-04-29T11:00:00Z',
    },
    // ... plusieurs sélections possibles
  ],
  cartMode: 'simple' | 'combined' // user choisit à la validation
}
```

### Mockup visuel (en mode "pas surchargé")

```
┌────────────────────────────────────────┐
│ TopBar : 👑12 INSIDERS↔  🔔 🧑          │
├────────────────────────────────────────┤
│ NOUVEAU PARI                           │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ ┌──────────────┬─────────────┐         │
│ │ Depuis match │  Manuel     │ ← tabs  │
│ └──────────────┴─────────────┘         │
│                                        │
│ Filtres :                              │
│ [Aujourd'hui] [Demain] [Cette semaine] │
│ [ATP] [WTA]                            │
│                                        │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ ATP MADRID · 1/4 FINALE                │
│                                        │
│ ┌─────────────────────────────────┐    │
│ │  🇪🇸 ALCARAZ  vs  🇮🇹 SINNER     │    │
│ │  Mer 29 avr · 11:00            │    │
│ │  Surface : Terre battue        │    │
│ │  ─────────────────────────────  │    │
│ │  H2H : Alcaraz mène 5-4        │    │
│ │  [Voir les options →]          │    │
│ └─────────────────────────────────┘    │
│                                        │
│ ┌─────────────────────────────────┐    │
│ │  🇩🇪 ZVEREV  vs  🇫🇷 FILS      │    │
│ │  Mer 29 avr · 13:30            │    │
│ │  ...                           │    │
│ └─────────────────────────────────┘    │
│                                        │
└────────────────────────────────────────┘
       ↑ Si panier > 0 :
┌────────────────────────────────────────┐
│ 🛒 2 sélections · Voir le panier →     │ ← sticky bottom
└────────────────────────────────────────┘
```

### Cards de match — design

Chaque card matche le DS :
- Background : ink-800 avec border ink-600
- Drapeaux pays (autorisés au DS, on a la map dans `data/players.js`)
- Noms en Plus Jakarta Sans 600
- "ATP MADRID · 1/4" en micro caps blue-500
- Surface en pill discrète (couleur selon surface : terre = orange, dur = bleu, gazon = vert, indoor = gris)
- H2H affiché en sub si dispo (small, fg-3)
- Pas de visuel 3D (sobre comme ton DS)

### Effort estimé : 3-4 sessions

- **Session F1-A** : Wrapper API tennis + cache client + page wizard avec tabs + cards de match (statiques)
- **Session F1-B** : Bottom sheet options de pari + panier state + panier flottant
- **Session F1-C** : Écran panier complet + saisie cote/mise + validation → insert bets
- **Session F1-D** : Polish UX, gestion edge cases (pas de match dispo, search, etc.)

---

## 🤖 FEATURE 2 — Chatbot Insiders

### Objectif

Un chat où le user pose des questions et reçoit des réponses contextualisées, croisant :
- Son profil de pari (paris passés, ROI, surfaces préférées, points faibles)
- La physionomie d'un match (joueurs, H2H, surface, classement, forme)
- Le contexte général (tournoi, importance, météo si dispo)

### Décisions validées
- ✅ Anthropic Claude Haiku 4.5 (Q3)
- ✅ Coût ~$0.003/question, ~1500 questions pour $5

### Flow utilisateur

```
1. Tap sur "Insiders Bot" depuis Community ou TopBar
   ↓
2. Écran chat avec :
   - Suggestions de questions ("Devrais-je parier sur Alcaraz vs Sinner ?")
   - Champ de saisie en bas
   ↓
3. User pose sa question
   ↓
4. Claude reçoit :
   - System prompt avec : profil du user (paris passés, ROI par surface, etc.)
   - Contexte du match évoqué (si question sur un match précis)
   - Question
   ↓
5. Claude répond avec :
   - Analyse de la cohérence avec le profil ("Tu as +18% ROI sur clay, c'est ton terrain")
   - Analyse du match (H2H, forme, etc.)
   - Recommandation prudente (jamais "joue 100€" — toujours conseil avec disclaimer)
   ↓
6. La conversation est sauvegardée dans une table chat_messages
```

### Architecture technique

#### Nouveaux fichiers
- `src/pages/Bot.jsx` — UI chat (style messagerie)
- `src/lib/bot.js` — wrapper de l'API Anthropic + construction du contexte
- `supabase/functions/bot_chat/index.ts` — Edge Function qui appelle Anthropic (la clé API ne doit JAMAIS être côté client)

#### Tables DB
```sql
create table public.bot_conversations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade,
  title text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.bot_messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references public.bot_conversations(id) on delete cascade,
  role text not null,           -- 'user' | 'assistant'
  content text not null,
  metadata jsonb default '{}',  -- ex: { matchId, players, contextUsed }
  created_at timestamptz default now()
);
```

#### Construction du contexte (côté edge function)

Quand le user pose une question, l'edge function fait :

```typescript
// 1. Récupère le profil de pari
const userStats = {
  totalBets: 87,
  roiOverall: 12.4,
  roiByCurrentSurface: 18.2, // s'il a mentionné un match sur clay
  bestSurface: 'clay',
  worstBetType: 'live',      // type de pari qui le fait perdre
  recentTrend: '+5% sur 30 derniers jours',
  knownPatterns: ['parie souvent après 21h', 'mises trop élevées sur outsiders'],
}

// 2. Si la question évoque un match, récupère sa physionomie
const matchContext = {
  players: ['Alcaraz', 'Sinner'],
  surface: 'clay',
  tournament: 'ATP Madrid',
  round: 'QF',
  h2h: 'Alcaraz 5-4',
  recentForm: { p1: 'WWLWW', p2: 'WWWWW' },
  rankings: { p1: 3, p2: 1 },
}

// 3. Construit le system prompt
const systemPrompt = `Tu es Insiders Bot, un assistant analytique pour parieurs de tennis.
Tu connais ce user :
- ROI global : ${userStats.roiOverall}%
- Meilleure surface : ${userStats.bestSurface} (ROI ${userStats.roiByCurrentSurface}%)
- Type de pari à éviter : ${userStats.worstBetType}
- Patterns observés : ${userStats.knownPatterns.join(', ')}

Pour ce match (si pertinent) :
${JSON.stringify(matchContext)}

Règles strictes :
- JAMAIS conseiller un montant précis à miser
- TOUJOURS rappeler que parier comporte des risques
- Croiser le profil user et le contexte match dans ta réponse
- Réponse en français, ton professionnel mais chaleureux
- 100-150 mots max
`

// 4. Appelle Claude
const response = await anthropic.messages.create({
  model: 'claude-haiku-4-5',
  max_tokens: 400,
  system: systemPrompt,
  messages: [...conversationHistory, { role: 'user', content: userQuestion }]
})

// 5. Sauvegarde la réponse en DB et la retourne
```

#### Sécurité
- Clé API Anthropic stockée dans Supabase Secrets (`ANTHROPIC_API_KEY`)
- L'edge function authentifie le user via le Authorization header
- Rate limit côté edge function : 20 questions/heure par user (anti-abus)
- Coût plafonné via le rate limit + Anthropic prepaid

### Mockup UI

```
┌────────────────────────────────────────┐
│ TopBar : ← INSIDERS BOT          🔔 🧑 │
├────────────────────────────────────────┤
│                                        │
│  Suggestions :                         │
│  ┌─────────────────────────────┐       │
│  │ Devrais-je parier sur       │       │
│  │ Alcaraz vs Sinner ?         │       │
│  └─────────────────────────────┘       │
│  ┌─────────────────────────────┐       │
│  │ Quels sont mes points faibles│       │
│  │ en pari combiné ?            │       │
│  └─────────────────────────────┘       │
│                                        │
│  ─── Conversation ───                  │
│                                        │
│           ┌────────────────────┐       │
│           │ Devrais-je parier  │       │
│           │ Alcaraz vs Sinner? │ ← User│
│           └────────────────────┘       │
│                                        │
│  ┌────────────────────────────┐        │
│  │ Sur clay, ton ROI est de   │        │
│  │ +18% — c'est ta meilleure  │        │
│  │ surface. Le H2H Alcaraz/   │        │
│  │ Sinner est serré (5-4).   │        │
│  │ Mais sur terre, Alcaraz a  │        │
│  │ remporté leurs 3 derniers. │        │
│  │ Reste prudent sur la mise. │  ← Bot │
│  └────────────────────────────┘        │
│                                        │
├────────────────────────────────────────┤
│ [Pose ta question...]            [→]   │
└────────────────────────────────────────┘
```

### Effort estimé : 2-3 sessions

- **Session F2-A** : SQL tables + Edge Function bot_chat avec construction du contexte + intégration Anthropic
- **Session F2-B** : UI chat (page Bot, messages, suggestions, historique)
- **Session F2-C** : Polish (rate limiting visuel, conversation history, tests)

---

## 📊 FEATURE 3 — Stratégies personnalisées avec hard limits

### Objectif

Quand le user a accumulé assez de data (~30 paris settled), Insiders **détecte ses patterns de rentabilité** et lui **propose une stratégie personnalisée** sous forme de règles précises. Si le user accepte, ces règles deviennent des **hard limits** appliqués dans l'app.

### Décisions validées (Q4)
- ✅ Approche en 2 temps : détection auto + proposition + acceptation par le user → activation des hard limits
- ✅ Si pas accepté, juste des conseils visuels (pas de hard block)

### Exemple concret

User a 50 paris dans son historique. L'algo détecte :
- Son ROI sur tennis féminin : +24% (vs +6% sur masculin)
- Mises qui dépassent 5% de bankroll : ROI -12% (vs +8% sinon)
- Paris en live : ROI -8% (vs +14% en pre-match)
- Paris du mercredi : ROI -15% (statistiquement significatif sur 12 mercredis)
- Paris après 21h : ROI -22%

Insiders propose la stratégie :

```
🎯 TA STRATÉGIE GAGNANTE
On a analysé tes 50 paris. Voici ta formule personnelle pour devenir rentable :

🎾 SEULEMENT TENNIS FÉMININ
   Ton ROI WTA : +24%
   Ton ROI ATP : +6%

💰 MISE MAX 2% DE TA BANKROLL
   À +5% : tu perds en moyenne 12%
   À 1-2% : tu gagnes en moyenne 8%

⏰ JAMAIS APRÈS 21H
   Tes paris du soir : -22% de ROI

📅 JAMAIS LE MERCREDI
   Tes mercredis : -15% sur 12 mois

🚫 JAMAIS EN LIVE
   Live : -8%
   Pre-match : +14%

Si tu actives cette stratégie :
- Insiders bloquera physiquement tout pari hors de ces règles
- Tu pourras la désactiver à tout moment dans Settings

[Accepter la stratégie →]    [Pas maintenant]
```

### Architecture technique

#### Tables DB
```sql
-- Stratégie active de chaque user (max 1 active à la fois)
create table public.user_strategy (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  rules jsonb not null,
  -- Exemple :
  -- {
  --   "max_stake_pct": 2,
  --   "min_stake_pct": 1,
  --   "max_bets_per_day": 2,
  --   "allowed_sports": ["tennis"],
  --   "allowed_tours": ["wta"],
  --   "blocked_modes": ["live"],
  --   "blocked_weekdays": [3], // 0=dim, 3=mer
  --   "blocked_hours": [[21, 23], [0, 6]],
  --   "block_first_round": true
  -- }
  proposed_at timestamptz,           -- quand on a proposé la stratégie
  accepted_at timestamptz,           -- quand le user a accepté
  active boolean default false,
  updated_at timestamptz default now()
);

-- Historique des stratégies (audit + apprentissage)
create table public.strategy_history (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade,
  rules jsonb not null,
  detected_metrics jsonb,            -- les stats qui ont mené à cette propo
  status text,                        -- 'proposed' | 'accepted' | 'declined' | 'auto_replaced'
  created_at timestamptz default now()
);
```

#### Algorithme de détection de patterns

Côté serveur (edge function ou job nightly) :

```typescript
function detectStrategy(bets: Bet[]): Strategy {
  if (bets.length < 30) return null  // pas assez de data
  
  const settled = bets.filter(b => b.status !== 'pending')
  
  // 1. Trouver les axes où le user est significativement meilleur/pire
  const axes = [
    analyzeBy(settled, 'tour'),         // ATP vs WTA
    analyzeBy(settled, 'surface'),       // clay/hard/grass/indoor
    analyzeBy(settled, 'mode'),          // live vs pre-match
    analyzeBy(settled, 'weekday'),       // jour de la semaine
    analyzeBy(settled, 'hour'),          // heure de la journée
    analyzeBy(settled, 'oddRange'),      // cotes basses vs hautes
    analyzeBy(settled, 'stakePct'),      // % de bankroll utilisée
  ]
  
  // 2. Pour chaque axe, garder ce qui est statistiquement significatif
  //    (ROI > +10% ou < -10%, et N >= 5 paris dans la catégorie)
  
  // 3. Construire les règles
  const rules = {
    allowed_tours: [...top tours par ROI],
    blocked_modes: [...modes avec ROI < -5%],
    blocked_weekdays: [...jours avec ROI < -10%],
    max_stake_pct: optimalStakePct,
    // etc.
  }
  
  return rules
}
```

#### Application des hard limits dans AddBet

```typescript
// Avant la validation d'un pari, on check
function validateBetAgainstStrategy(bet: Bet, strategy: Strategy): ValidationResult {
  if (!strategy?.active) return { ok: true }
  
  const errors = []
  
  // Mise trop élevée
  if (strategy.rules.max_stake_pct) {
    const stakePct = (bet.stake / bankroll) * 100
    if (stakePct > strategy.rules.max_stake_pct) {
      errors.push({
        type: 'max_stake_exceeded',
        message: `Ta stratégie limite tes mises à ${strategy.rules.max_stake_pct}% de ta bankroll (${(bankroll * strategy.rules.max_stake_pct/100).toFixed(0)}€).`,
      })
    }
  }
  
  // Sport non autorisé
  if (strategy.rules.allowed_sports && !strategy.rules.allowed_sports.includes(bet.sport)) {
    errors.push({ type: 'sport_blocked', message: `Ta stratégie ne couvre que : ${strategy.rules.allowed_sports.join(', ')}` })
  }
  
  // Mode bloqué (live)
  if (strategy.rules.blocked_modes?.includes(bet.mode)) {
    errors.push({ type: 'mode_blocked', message: `Tu as bloqué le mode "${bet.mode}" dans ta stratégie.` })
  }
  
  // Jour bloqué
  const today = new Date().getDay()
  if (strategy.rules.blocked_weekdays?.includes(today)) {
    errors.push({ type: 'weekday_blocked', message: `Tu as bloqué les ${dayName(today)} dans ta stratégie.` })
  }
  
  // Heure bloquée
  const hour = new Date().getHours()
  for (const [from, to] of (strategy.rules.blocked_hours || [])) {
    if (hour >= from && hour < to) {
      errors.push({ type: 'hour_blocked', message: `Pas de pari entre ${from}h et ${to}h.` })
    }
  }
  
  return { ok: errors.length === 0, errors }
}
```

#### UX dans AddBet quand un block est déclenché

```
┌────────────────────────────────────────┐
│ 🚫 PARI REFUSÉ                          │
│                                        │
│ Ta stratégie t'interdit ce pari :      │
│                                        │
│ • Mise trop élevée : 8% > 2% autorisé │
│ • Heure bloquée : 22h                  │
│                                        │
│ ┌──────────────────────────┐           │
│ │ Modifier la mise         │           │
│ └──────────────────────────┘           │
│                                        │
│ ─── ou ───                             │
│                                        │
│ Désactiver ma stratégie temporairement │
│ (3 jours, retour auto ensuite)         │
│ → Me débloque [Confirmer]              │
└────────────────────────────────────────┘
```

### Mockup UI — proposition de stratégie

Quand le user atteint 30 paris, une bannière apparaît dans Insights :

```
┌────────────────────────────────────────┐
│ 🎯 TA STRATÉGIE EST PRÊTE              │
│                                        │
│ On a analysé tes 47 paris.             │
│ On a trouvé une formule qui peut       │
│ multiplier ton ROI par 2.              │
│                                        │
│ [Voir ma stratégie →]                  │
└────────────────────────────────────────┘
```

Tap → page `/strategy` :

```
┌────────────────────────────────────────┐
│ TopBar : ← TA STRATÉGIE         🔔 🧑  │
├────────────────────────────────────────┤
│                                        │
│ ESTIMATION                             │
│ ┌─────────────────────────────┐       │
│ │ Sans stratégie : +6.4% ROI  │       │
│ │ Avec stratégie : +18.2% ROI │ ← gros│
│ └─────────────────────────────┘       │
│                                        │
│ TES 5 RÈGLES                           │
│                                        │
│ 🎾 Seulement WTA                       │
│    Ton ROI WTA : +24%                  │
│    Ton ROI ATP : +6%                   │
│                                        │
│ 💰 Mise max 2% bankroll                │
│    À +5% : -12% ROI                    │
│    À 1-2% : +8% ROI                    │
│                                        │
│ ⏰ Jamais après 21h                    │
│ 📅 Jamais le mercredi                  │
│ 🚫 Jamais en live                      │
│                                        │
│ ┌──────────────────────────┐           │
│ │ ✓ Activer ma stratégie   │ ← CTA blue│
│ └──────────────────────────┘           │
│                                        │
│ ┌──────────────────────────┐           │
│ │ Pas maintenant           │ ← ghost   │
│ └──────────────────────────┘           │
│                                        │
└────────────────────────────────────────┘
```

### Effort estimé : 2 sessions

- **Session F3-A** : SQL tables + Edge Function `compute_strategy` (analyse patterns, propose règles) + propagation côté front
- **Session F3-B** : UI page /strategy + intégration des hard limits dans AddBet + UX du block

---

## 📥 FEATURE 4 — Import des données existantes

### Objectif

Permettre aux nouveaux users de pré-remplir leur historique avec les paris déjà placés ailleurs (Winamax, Betclic, BetAnalytix), pour que le tracker ait immédiatement assez de data pour proposer des analyses pertinentes.

**Pourquoi c'est crucial** : un user qui s'inscrit avec 0 pari va devoir attendre des semaines avant de voir ses analyses se déclencher (Stratégie F3 nécessite 30 paris). S'il peut importer 200 paris d'un coup, l'app devient utile **dès le premier jour**.

### État de l'art en avril 2026

J'ai vérifié sur le web :

| Source | API publique ? | Export utilisateur ? | Verdict |
|---|---|---|---|
| **Winamax** | ❌ Non | ⚠️ Demande RGPD par email (formats non standards, principalement poker) | ❌ Pas de path propre |
| **Betclic** | ❌ Non | ⚠️ Demande RGPD aussi, formats variables | ❌ Pas de path propre |
| **Unibet** | ❌ Non | ⚠️ Idem | ❌ Pas de path propre |
| **BetAnalytix** | ❌ Pas d'API mais... | ✅ **CSV import disponible depuis mars 2024** | ✅ On peut s'aligner sur leur format CSV |

**Conclusion** : on ne peut **pas** importer en direct depuis les bookmakers (pas d'API, et le scraping serait techniquement et légalement risqué). Notre meilleur path :
1. **Import CSV générique** (notre format, simple et documenté)
2. **Import CSV BetAnalytix** (format connu, on le mappe vers le nôtre)
3. **Tutoriel d'export RGPD** depuis Winamax/Betclic + outil de conversion vers notre CSV

### Décisions à prendre

#### Q5 — Quel(s) format(s) d'import on supporte ?

- **Option A** : **CSV générique Insiders** uniquement (template à télécharger, le user remplit, importe)
- **Option B** : CSV générique + import depuis CSV BetAnalytix (format connu)
- **Option C** : A + B + tutoriel guidé pour récupérer ses données chez Winamax/Betclic via RGPD (~3 jours d'attente côté user pour recevoir l'email de Winamax)

**Ma reco : B** pour la V1. Le C est un effort marketing/contenu, on peut l'ajouter plus tard via un blog/aide.

### Architecture technique

#### Flow utilisateur

```
1. Onboarding (à la fin) ou Settings → "Importer des paris"
   ↓
2. Page /import :
   ┌─────────────────────────────────┐
   │ IMPORTE TES PARIS                │
   │                                 │
   │ Ton historique passé compte.    │
   │ Importe-le en quelques secondes.│
   │                                 │
   │ ┌─────────────────────────────┐ │
   │ │ 📄 CSV Insiders             │ │
   │ │ Notre format (recommandé)   │ │
   │ │ [Télécharger template]      │ │
   │ │ [Choisir mon fichier]       │ │
   │ └─────────────────────────────┘ │
   │                                 │
   │ ┌─────────────────────────────┐ │
   │ │ 📊 CSV BetAnalytix          │ │
   │ │ Export depuis BetAnalytix   │ │
   │ │ [Comment exporter ? →]      │ │
   │ │ [Choisir mon fichier]       │ │
   │ └─────────────────────────────┘ │
   │                                 │
   │ ┌─────────────────────────────┐ │
   │ │ 📋 Saisie manuelle massive  │ │
   │ │ Tableau type Excel intégré  │ │
   │ │ [Ouvrir l'éditeur →]        │ │
   │ └─────────────────────────────┘ │
   └─────────────────────────────────┘
   ↓
3. Le user uploade son CSV
   ↓
4. Page de mapping :
   - Visualisation des 5 premières lignes du CSV
   - Mapping automatique des colonnes si format connu
   - Sinon : dropdown "Quelle colonne contient la mise ?", "Quelle colonne contient la cote ?", etc.
   - Aperçu du résultat
   ↓
5. Validation → preview final :
   "Tu vas importer 247 paris. Continuer ?"
   ↓
6. Insertion par batch dans la table bets (avec un flag imported = true)
   ↓
7. Toast : "247 paris importés. Tes stats vont se rafraîchir."
   - Le user retombe sur la home avec ses analyses désormais riches
```

#### Format CSV Insiders (template)

```csv
date,sport,tournament,player1,player2,bet_type,bet_label,odd,stake,status,notes
2026-04-15,tennis,ATP Madrid,Alcaraz,Sinner,ml_p1,Alcaraz vainqueur,2.30,50,won,
2026-04-15,tennis,ATP Madrid,Zverev,Fils,ml_p2,Fils vainqueur,1.85,30,lost,
2026-04-16,tennis,WTA Madrid,Sabalenka,Swiatek,ml_p1,Sabalenka vainqueur,2.10,40,won,Pari pris en live
```

**Champs requis** : `date`, `sport`, `player1`, `player2`, `odd`, `stake`, `status`  
**Champs optionnels** : `tournament`, `bet_type`, `bet_label`, `notes`, `surface`

#### Format CSV BetAnalytix (à mapper)

À documenter une fois qu'on a un fichier exemple. Pour l'instant, on prévoit un mapping configurable côté UI.

#### Nouveaux fichiers
- `src/pages/ImportData.jsx` — page principale d'import
- `src/components/CsvUploader.jsx` — drop zone + parser
- `src/components/CsvMappingTable.jsx` — table de prévisualisation + mapping
- `src/lib/csv.js` — parser CSV (utilise `papaparse` déjà dispo dans Vite)
- `src/lib/import_mappers/insiders.js` — mapping format Insiders
- `src/lib/import_mappers/betanalytix.js` — mapping format BetAnalytix

#### Modèle DB

Aucune nouvelle table — on insère dans `bets` directement. Mais on ajoute :

```sql
alter table public.bets add column if not exists imported boolean default false;
alter table public.bets add column if not exists import_source text;
-- ex: 'csv_insiders', 'csv_betanalytix', 'manual_mass'
alter table public.bets add column if not exists import_batch_id uuid;
-- pour permettre un undo en bloc
```

#### Sécurité
- Limite **500 paris par import** (anti-abus)
- Validation stricte des champs (date valide, cote > 1, mise > 0)
- Possibilité d'**annuler le dernier import** dans Settings (on supprime tous les bets avec `import_batch_id = X`)

### Where to integrate ?

**3 points d'entrée** dans l'app :

1. **Onboarding** : à la dernière slide ou dans une étape avant la home, "Tu as un historique de paris ailleurs ? Importe-le."
2. **Settings → Données** : section "Importer / Exporter" avec liens
3. **Empty state Insights** : quand le user a 0 pari, en plus du CTA "Ajouter un pari", afficher "ou importer un fichier"

### Effort estimé : 2 sessions

- **Session F4-A** : Page import + parser CSV + mapping format Insiders (notre format) + insertion DB
- **Session F4-B** : Mapping BetAnalytix + saisie manuelle massive + tutoriel RGPD

### Considérations

- **Quota Free vs Pro** : si on a des limites de paris stockés, l'import doit respecter le quota (ex. 500 max sur Free)
- **Doublons** : si le user importe 2x le même fichier, comment on dédoublonne ? Proposition : dédup par `(date + player1 + player2 + stake + odd)` — si exact match, on skip
- **Progression** : pour 500 paris, l'insertion peut prendre ~5-10 sec. Afficher une progress bar
- **Confidentialité** : le CSV reste côté client jusqu'à la validation. On n'envoie rien au serveur tant que le user n'a pas confirmé.

---

## 🗺️ Roadmap finale

| Ordre | Feature | Effort | Sessions |
|---|---|---|---|
| 1 | Fixes UX immédiats | XS | ✅ FAIT |
| 2 | F4 — Import CSV (priorité haute, débloque F3) | M | 2 |
| 3 | F1 — Système panier de paris | XL | 4 |
| 4 | F2 — Chatbot LLM | L | 3 |
| 5 | F3 — Stratégies + hard limits | L | 2 |
| **Total** | | | **11 sessions** |

### Pourquoi ce nouvel ordre

J'ai déplacé F4 (Import) en priorité 2 car **il débloque la valeur de F3** (qui demande 30 paris).
Sans F4, le user attend des semaines avant que ses analyses se déclenchent.
Avec F4, dès le 1er jour, il importe 200 paris et tout devient utile immédiatement.

### Ordre logique de livraison

**Pourquoi cet ordre :**
1. **F4** d'abord (Import) car il rend l'app **utile dès le jour 1** pour les nouveaux users qui ont déjà un historique
2. **F1** (Panier) car c'est la nouvelle expérience principale d'ajout de pari
3. **F2** (Bot) bénéficie d'avoir un user avec des paris saisis (data plus propre)
4. **F3** (Stratégies) en dernier car nécessite ~30 paris — qui sont garantis grâce à F4 d'ici là

---

## ⚠️ Considérations importantes

### Légal / éthique
- F2 et F3 vont vers du conseil. Il faut un **disclaimer permanent** quelque part : "Insiders est un outil d'analyse, pas un conseil financier. Parier comporte des risques."
- F3 avec hard limits est **côté responsibilisation** — c'est plutôt safe-gambling-friendly et pourrait être un argument marketing.

### Coûts récurrents
- F2 : ~$0.003 / question via Anthropic. Avec 100 users actifs et 5 questions/mois chacun, ça fait $1.50/mois. Très soutenable.
- F1 : déjà couvert par TennisApi free tier.

### Performance
- F1 : cache des matchs côté client 5 min, on évite de spam l'API
- F2 : streaming SSE pour la réponse du bot (effet "ChatGPT" — texte qui s'affiche progressivement)
- F3 : analyse des patterns à faire côté serveur (edge function) plutôt qu'au client (lourd)

### Restructuration de l'app

L'ajout de F1 va potentiellement bouger la BottomNav :

**BottomNav actuelle** : Insights · Mes paris · [+] · Tennis · Stats

**Proposition pour Phase 2** :
- Le bouton [+] ouvre maintenant le **wizard de paris** (F1) au lieu d'AddBet directement
- Le bouton "Tennis" pourrait disparaître (puisque les matchs sont maintenant dans le wizard) → libère une place
- Nouveau slot : **Bot** (F2) ou **Stratégie** (F3) selon priorité

**À décider en fonction de l'avancement.** Pas de décision urgente.

---

## ❓ Questions ouvertes pour toi

Avant qu'on commence F4, valide ces 5 points :

1. **L'ordre proposé (F4 → F1 → F2 → F3) te convient ?** F4 d'abord car ça rend l'app utile dès le jour 1 et débloque la valeur de F3.

2. **Pour F1, tu valides que le [+] de la BottomNav ouvre désormais le wizard** (avec onglets "Depuis match" / "Manuel") au lieu de l'AddBet manuel direct ?

3. **Pour F2, le bot est accessible depuis où ?**
   - Option A : Une nouvelle entrée "Bot" dans BottomNav
   - Option B : Une card dans `/community`
   - Option C : Un bouton flottant sur Insights ("💬 Demande à Insiders Bot")

4. **Pour F3, à quel seuil on propose la stratégie ?**
   - 20 paris settled (rapide, peut-être pas assez stat-significatif)
   - 30 paris settled (équilibré — ma reco)
   - 50 paris settled (très fiable mais le user attend longtemps)

5. **Pour F4 (Import), tu valides l'option B (CSV générique + CSV BetAnalytix) ?**
   - Option A : CSV générique Insiders uniquement
   - **Option B : A + import depuis CSV BetAnalytix (ma reco)**
   - Option C : B + tutoriel guidé pour récupérer ses données chez Winamax/Betclic via RGPD (effort marketing en plus)

---

## 📝 Conclusion

Ce document est une carte. Il sera mis à jour à chaque session pour refléter les choix concrets.

Au prochain message, dis-moi :
- Ce qui est validé tel quel
- Ce que tu veux modifier
- Tes réponses aux 4 questions ci-dessus

Une fois validé, on commence F1-A (~3-4 tool calls de SQL/setup, le code arrive ensuite).
