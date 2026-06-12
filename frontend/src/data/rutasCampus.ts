/**
 * rutasCampus.ts — Rutas predefinidas del campus UAGRM.
 *
 * Usadas como fallback offline cuando OSRM no responde o supera el
 * timeout de 3 s. Las polilíneas fueron trazadas sobre el viario
 * interno real del campus a partir de la entrada norte.
 *
 * Origen común de todas las rutas:
 *   Entrada norte campus UAGRM  →  -17.773011, -63.197155
 */

export type Coord = [number, number]

export interface RutaPredefinida {
  id: string
  /** Zona de destino asociada (A = Noreste, B = Oeste/La Poza, C = Sur/Politécnica, D = Centro Oeste/Módulo 264) */
  zonaId: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'
  descripcion: string
  /** Polilínea GPS verificada en campo — [lat, lng] */
  puntos: Coord[]
}

// ── Utilidades geométricas ─────────────────────────────────────────────────

/** Distancia en km entre dos coordenadas GPS (fórmula haversine) */
export function distanciaHaversine(a: Coord, b: Coord): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b[0] - a[0])
  const dLon = toRad(b[1] - a[1])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Longitud total de una polilínea en km (suma de segmentos haversine) */
export function longitudRuta(puntos: Coord[]): number {
  let dist = 0
  for (let i = 0; i < puntos.length - 1; i++) {
    dist += distanciaHaversine(puntos[i], puntos[i + 1])
  }
  return dist
}

// ── Segmento 1: entrada norte → primer tramo → Zona B ─────────────────────
//   Ruta corta que gira a la izquierda desde la portería hacia La Poza.
const SEGMENTO_1: Coord[] = [
  [-17.773011, -63.197155], [-17.773234, -63.197158], [-17.773678, -63.197204],
  [-17.774485, -63.197278], [-17.774447, -63.197891],
]

// ── Segmento 2: entrada norte → rotonda → Zona B ──────────────────────────
//   Recorre el eje norte-sur hasta la rotonda interna, girando hacia el oeste.
const SEGMENTO_2: Coord[] = [
  [-17.773011, -63.197155], [-17.773234, -63.197158], [-17.774909, -63.197319],
  [-17.775146, -63.197335], [-17.775377, -63.197393], [-17.775404, -63.197454],
  [-17.775430, -63.197509], [-17.775457, -63.197558], [-17.775486, -63.197591],
  [-17.775529, -63.197625], [-17.775574, -63.197651], [-17.775635, -63.197672],
  [-17.775688, -63.197683], [-17.775679, -63.197966],
]

// ── Segmento 3: entrada norte → curva completa rotonda → sureste → Zona C ──
//   Rodea la rotonda y baja hacia la Facultad Politécnica (sector sur).
const SEGMENTO_3: Coord[] = [
  [-17.773011, -63.197155], [-17.773234, -63.197158], [-17.774909, -63.197319],
  [-17.775146, -63.197335], [-17.775377, -63.197393], [-17.775404, -63.197454],
  [-17.775430, -63.197509], [-17.775457, -63.197558], [-17.775486, -63.197591],
  [-17.775529, -63.197625], [-17.775574, -63.197651], [-17.775635, -63.197672],
  [-17.775688, -63.197683], [-17.775738, -63.197683], [-17.775782, -63.197674],
  [-17.775827, -63.197659], [-17.775861, -63.197638], [-17.775894, -63.197623],
  [-17.775921, -63.197600], [-17.775952, -63.197575], [-17.775979, -63.197545],
  [-17.776004, -63.197513], [-17.776024, -63.197467], [-17.776040, -63.197420],
  [-17.776056, -63.197344], [-17.776058, -63.197262], [-17.776038, -63.197194],
  [-17.776018, -63.197137], [-17.775993, -63.197088], [-17.775955, -63.197044],
  [-17.775919, -63.197006], [-17.775877, -63.196986], [-17.775843, -63.196972],
  [-17.775838, -63.196310], [-17.775915, -63.195267], [-17.776017, -63.195271],
  [-17.776797, -63.195430], [-17.777420, -63.195353], [-17.777570, -63.195379],
  [-17.777615, -63.195406], [-17.777637, -63.195447], [-17.777639, -63.195491],
  [-17.777548, -63.195963], [-17.777516, -63.195967], [-17.777460, -63.195980],
  [-17.777425, -63.195997],
]

// ── Segmento 9: entrada norte → rotonda completa → vuelta → Zona H ───────────
//   Recorre la rotonda entera y regresa hacia el parqueo H (sector central).
const SEGMENTO_9: Coord[] = [
  [-17.773011, -63.197155], [-17.773465, -63.197183], [-17.775108, -63.197329],
  [-17.775284, -63.197359], [-17.775383, -63.197388], [-17.775409, -63.197476],
  [-17.775450, -63.197548], [-17.775488, -63.197593], [-17.775527, -63.197631],
  [-17.775583, -63.197658], [-17.775643, -63.197672], [-17.775686, -63.197681],
  [-17.775740, -63.197679], [-17.775815, -63.197670], [-17.775864, -63.197640],
  [-17.775905, -63.197616], [-17.775942, -63.197586], [-17.775965, -63.197552],
  [-17.775995, -63.197521], [-17.776017, -63.197483], [-17.776034, -63.197446],
  [-17.776047, -63.197406], [-17.776053, -63.197386], [-17.776054, -63.197332],
  [-17.776058, -63.197296], [-17.776053, -63.197258], [-17.776045, -63.197222],
  [-17.776033, -63.197184], [-17.776018, -63.197152], [-17.776008, -63.197119],
  [-17.775989, -63.197085], [-17.775966, -63.197059], [-17.775937, -63.197032],
  [-17.775908, -63.197007], [-17.775845, -63.196973], [-17.775803, -63.196969],
  [-17.775684, -63.196973], [-17.775608, -63.196981], [-17.775567, -63.196994],
  [-17.775533, -63.197019], [-17.775500, -63.197043], [-17.775461, -63.197066],
  [-17.775430, -63.197060], [-17.775385, -63.197064], [-17.775343, -63.197066],
  [-17.775314, -63.197070], [-17.775286, -63.197074], [-17.775249, -63.197085],
  [-17.775211, -63.197098], [-17.775175, -63.197105], [-17.774929, -63.197077],
  // Llegada a Zona H
  [-17.774922, -63.197048],
]

// ── Segmento 8: Portería Este → rodea parqueo → Zona G ───────────────────────
//   Entra por la Portería Este y bordea el parqueo circular junto a Av. 26 Feb.
const SEGMENTO_8: Coord[] = [
  [-17.777649, -63.193448],
  [-17.777537, -63.193824], [-17.777503, -63.193808], [-17.777481, -63.193800],
  [-17.777459, -63.193795], [-17.777451, -63.193792],
  [-17.777392, -63.193952], [-17.777233, -63.193893],
  // Llegada a Zona G
  [-17.777218, -63.193932],
]

// ── Segmento 7: acceso noreste → avenida interna este → Zona F ───────────────
//   Entra por el acceso noreste del campus y baja hacia el Auditorio Politécnica.
const SEGMENTO_7: Coord[] = [
  [-17.773577, -63.192559], [-17.773770, -63.192663], [-17.773909, -63.192735],
  [-17.774027, -63.192800], [-17.774133, -63.192849], [-17.774330, -63.192948],
  [-17.774458, -63.193006], [-17.774637, -63.193080], [-17.774755, -63.193115],
  [-17.774865, -63.193154], [-17.774989, -63.193208],
  [-17.775016, -63.193166], [-17.775025, -63.193128], [-17.775043, -63.193088],
  // Llegada a Zona F
  [-17.775147, -63.193097],
]

// ── Segmento 6: entrada norte → eje sur → giro oeste → Zona E ────────────────
//   Baja por la avenida interna y gira al oeste hacia el sector La Poza Sur.
const SEGMENTO_6: Coord[] = [
  [-17.773011, -63.197155], [-17.773465, -63.197183], [-17.775108, -63.197329],
  [-17.775284, -63.197359], [-17.775383, -63.197388], [-17.775409, -63.197476],
  [-17.775450, -63.197548], [-17.775488, -63.197593], [-17.775527, -63.197631],
  [-17.775583, -63.197658], [-17.775643, -63.197672], [-17.775686, -63.197681],
  [-17.775680, -63.197970],
  // Llegada a Zona E
  [-17.775683, -63.198159],
]

// ── Segmento 5: entrada norte → rotonda → salida suroeste → Zona D ──────────
//   Toma el mismo eje norte–rotonda que SEGMENTO_3, pero en la parte baja de
//   la curva gira hacia el suroeste para llegar al Módulo 264 (Zona D).
const SEGMENTO_5: Coord[] = [
  [-17.773011, -63.197155], [-17.773234, -63.197158], [-17.774909, -63.197319],
  [-17.775146, -63.197335], [-17.775377, -63.197393], [-17.775404, -63.197454],
  [-17.775430, -63.197509], [-17.775457, -63.197558], [-17.775486, -63.197591],
  [-17.775529, -63.197625], [-17.775574, -63.197651], [-17.775635, -63.197672],
  [-17.775688, -63.197683], [-17.775738, -63.197683], [-17.775782, -63.197674],
  [-17.775827, -63.197659], [-17.775861, -63.197638], [-17.775894, -63.197623],
  [-17.775921, -63.197600], [-17.775952, -63.197575], [-17.775979, -63.197545],
  [-17.776004, -63.197513], [-17.776024, -63.197467], [-17.776040, -63.197420],
  [-17.776056, -63.197344], [-17.776058, -63.197262],
  // Sale de la rotonda hacia el suroeste → Zona D (Módulo 264)
  [-17.776491, -63.197433],
]

// ── Segmento 4: entrada norte → rotonda → rama norte interna → Zona A ──────
//   Tras la rotonda toma el pasaje interno que sube hacia el Módulo 250.
const SEGMENTO_4: Coord[] = [
  [-17.773011, -63.197155], [-17.773234, -63.197158], [-17.774909, -63.197319],
  [-17.775146, -63.197335], [-17.775377, -63.197393], [-17.775404, -63.197454],
  [-17.775430, -63.197509], [-17.775457, -63.197558], [-17.775486, -63.197591],
  [-17.775529, -63.197625], [-17.775574, -63.197651], [-17.775635, -63.197672],
  [-17.775688, -63.197683], [-17.775738, -63.197683], [-17.775782, -63.197674],
  [-17.775827, -63.197659], [-17.775861, -63.197638], [-17.775894, -63.197623],
  [-17.775921, -63.197600], [-17.775952, -63.197575], [-17.775979, -63.197545],
  [-17.776004, -63.197513], [-17.776024, -63.197467], [-17.776040, -63.197420],
  [-17.776056, -63.197344], [-17.776058, -63.197262], [-17.776038, -63.197194],
  [-17.776018, -63.197137], [-17.775993, -63.197088], [-17.775955, -63.197044],
  [-17.775919, -63.197006], [-17.775877, -63.196986], [-17.775843, -63.196972],
  [-17.775838, -63.196310], [-17.775915, -63.195267], [-17.775801, -63.195274],
  [-17.775736, -63.195283], [-17.775710, -63.195288], [-17.775692, -63.195291],
  [-17.775674, -63.195294], [-17.775659, -63.195295], [-17.775644, -63.195295],
  [-17.775629, -63.195295], [-17.775612, -63.195293], [-17.775599, -63.195293],
  [-17.775579, -63.195290], [-17.775563, -63.195287], [-17.775544, -63.195286],
  [-17.775527, -63.195285], [-17.775510, -63.195285], [-17.775495, -63.195287],
  [-17.775477, -63.195292], [-17.775464, -63.195297], [-17.775453, -63.195305],
  [-17.775439, -63.195314], [-17.775419, -63.195329], [-17.775406, -63.195336],
  [-17.775393, -63.195347], [-17.775383, -63.195354], [-17.775369, -63.195364],
  [-17.775355, -63.195371], [-17.775339, -63.195374], [-17.775328, -63.195377],
  [-17.775308, -63.195380], [-17.775282, -63.195383],
]

// ── Catálogo de rutas ──────────────────────────────────────────────────────
export const RUTAS_PREDEFINIDAS: RutaPredefinida[] = [
  {
    id: 'seg1',
    zonaId: 'B',
    descripcion: 'Entrada norte → acceso directo Zona B (La Poza / Estadio)',
    puntos: SEGMENTO_1,
  },
  {
    id: 'seg2',
    zonaId: 'B',
    descripcion: 'Entrada norte → rotonda → Zona B (La Poza / Estadio)',
    puntos: SEGMENTO_2,
  },
  {
    id: 'seg3',
    zonaId: 'C',
    descripcion: 'Entrada norte → rotonda completa → sureste → Zona C (Fac. Politécnica)',
    puntos: SEGMENTO_3,
  },
  {
    id: 'seg4',
    zonaId: 'A',
    descripcion: 'Entrada norte → rotonda → rama norte interna → Zona A (Módulo 250)',
    puntos: SEGMENTO_4,
  },
  {
    id: 'seg5',
    zonaId: 'D',
    descripcion: 'Entrada norte → rotonda → salida suroeste → Zona D (Módulo 264)',
    puntos: SEGMENTO_5,
  },
  {
    id: 'seg6',
    zonaId: 'E',
    descripcion: 'Entrada norte → eje sur → giro oeste → Zona E (La Poza Sur)',
    puntos: SEGMENTO_6,
  },
  {
    id: 'seg7',
    zonaId: 'F',
    descripcion: 'Acceso noreste → avenida interna este → Zona F (Auditorio Politécnica)',
    puntos: SEGMENTO_7,
  },
  {
    id: 'seg8',
    zonaId: 'G',
    descripcion: 'Portería Este → rodea parqueo → Zona G (Av. 26 de Febrero)',
    puntos: SEGMENTO_8,
  },
  {
    id: 'seg9',
    zonaId: 'H',
    descripcion: 'Entrada norte → rotonda completa → vuelta → Zona H (sector central)',
    puntos: SEGMENTO_9,
  },
]

/**
 * Devuelve la ruta predefinida cuyo punto final sea más cercano a las
 * coordenadas dadas (centroide de la zona de destino).
 *
 * Uso: elegir el fallback offline para una zona concreta cuando OSRM falla.
 */
export function elegirRutaParaZona(zonaCoords: Coord): RutaPredefinida {
  return [...RUTAS_PREDEFINIDAS].sort((a, b) => {
    const fa = a.puntos[a.puntos.length - 1]
    const fb = b.puntos[b.puntos.length - 1]
    return distanciaHaversine(fa, zonaCoords) - distanciaHaversine(fb, zonaCoords)
  })[0]
}
