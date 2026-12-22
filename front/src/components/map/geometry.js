// Géométrie de la carte : grille de sommets partagés, légèrement déformée

// Générateur pseudo-aléatoire déterministe (mulberry32)
export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const LAND = { x0: 120, y0: 120, w: 760, h: 560, n: 4 }
const cw = LAND.w / LAND.n
const ch = LAND.h / LAND.n

// Sommets (n+1)x(n+1) : l'intérieur bouge dans les deux sens, le bord seulement le long de l'arête
function buildVertices() {
  const rnd = seeded(20240611)
  const v = []
  for (let j = 0; j <= LAND.n; j++) {
    v[j] = []
    for (let i = 0; i <= LAND.n; i++) {
      let dx = (rnd() - 0.5) * cw * 0.34
      let dy = (rnd() - 0.5) * ch * 0.34
      if (i === 0 || i === LAND.n) dx = 0
      if (j === 0 || j === LAND.n) dy = 0
      v[j][i] = { x: LAND.x0 + i * cw + dx, y: LAND.y0 + j * ch + dy }
    }
  }
  return v
}

const V = buildVertices()

// Point intermédiaire d'une arête (partagé entre deux cellules voisines)
const midCache = new Map()
function mid(a, b, key) {
  if (midCache.has(key)) return midCache.get(key)
  const rnd = seeded(key.split('').reduce((s, c) => s * 31 + c.charCodeAt(0), 7))
  const nx = -(b.y - a.y)
  const ny = b.x - a.x
  const len = Math.hypot(nx, ny) || 1
  const k = (rnd() - 0.5) * 26
  const p = { x: (a.x + b.x) / 2 + (nx / len) * k, y: (a.y + b.y) / 2 + (ny / len) * k }
  midCache.set(key, p)
  return p
}

// Polygone d'un territoire (x, y entre 0 et 3) : 4 coins + 4 milieux d'arêtes
export function territoryPoints(x, y) {
  const tl = V[y][x], tr = V[y][x + 1], br = V[y + 1][x + 1], bl = V[y + 1][x]
  return [
    tl, mid(tl, tr, `h${x},${y}`),
    tr, mid(tr, br, `v${x + 1},${y}`),
    br, mid(bl, br, `h${x},${y + 1}`),
    bl, mid(tl, bl, `v${x},${y}`),
  ]
}

export function pointsToPath(pts) {
  return pts.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ') + ' Z'
}

export function centroid(pts) {
  const s = pts.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 })
  return { x: s.x / pts.length, y: s.y / pts.length }
}

// Contour extérieur (côte) : parcours des arêtes de bord, dans le sens horaire
export function coastPath() {
  const n = LAND.n
  const pts = []
  for (let x = 0; x < n; x++) pts.push(...territoryPoints(x, 0).slice(0, 2))
  for (let y = 0; y < n; y++) pts.push(...territoryPoints(n - 1, y).slice(2, 4))
  for (let x = n - 1; x >= 0; x--) pts.push(...territoryPoints(x, n - 1).slice(4, 6))
  for (let y = n - 1; y >= 0; y--) pts.push(...territoryPoints(0, y).slice(6, 8))
  return pointsToPath(pts)
}

// Aléa stable par territoire (type de terrain)
export function terrainOf(x, y) {
  const r = seeded(x * 7 + y * 13 + 5)()
  return r < 0.34 ? 'hills' : r < 0.68 ? 'fields' : 'plain'
}

// Chance de victoire : jet uniforme dans [0.8 ; 1.2], succès si puissance * jet >= défense
export function winChance(power, defense) {
  if (!power || power <= 0) return 0
  return Math.max(0, Math.min(1, (1.2 - defense / power) / 0.4))
}

export function chanceLabel(p) {
  if (p >= 1) return 'Victoire certaine'
  if (p >= 0.65) return 'Favorable'
  if (p >= 0.3) return 'Risqué'
  if (p > 0) return 'Suicidaire'
  return 'Impossible'
}

export function chanceColor(p) {
  if (p >= 0.65) return 'var(--friend)'
  if (p >= 0.3) return 'var(--gold)'
  return 'var(--enemy)'
}

export const colLetter = (x) => 'ABCD'[x]
export const coordOf = (t) => `${colLetter(t.x)}${t.y + 1}`
