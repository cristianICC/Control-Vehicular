/**
 * Service Worker — Modo offline para el Panel Guardia.
 *
 * Estrategia:
 *   - Intercepta POST /graphql/ con mutation registrarAccesoManual
 *   - Si la red falla → guarda en IndexedDB (con headers de auth)
 *   - Al recuperar conectividad → sincroniza en orden cronológico
 *   - Conflictos de estado (ya dentro/fuera) → se marcan como resueltos sin reintentar
 *   - QR dinámico TOTP queda deshabilitado offline (requiere validación en servidor)
 */

const DB_NAME    = 'vehicular_offline'
const DB_VERSION = 1
const STORE_NAME = 'accesos_pendientes'

// ── Errores de negocio que no tienen sentido reintentar ────────────────────
const ERRORES_CONFLICTO = [
  'ya está dentro', 'ya está fuera', 'ya ingresó', 'ya salió',
  'ya tiene registros', 'no se puede registrar',
]

// ── IndexedDB helpers ──────────────────────────────────────────────────────

function abrirDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = e => {
      const db = e.target.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true })
        store.createIndex('timestamp', 'timestamp', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror   = () => reject(req.error)
  })
}

async function guardarPendiente(payload) {
  const db    = await abrirDB()
  const tx    = db.transaction(STORE_NAME, 'readwrite')
  const store = tx.objectStore(STORE_NAME)
  return new Promise((resolve, reject) => {
    const req = store.add({
      ...payload,
      timestamp:    Date.now(),
      sincronizado: false,
      conflicto:    false,
    })
    req.onsuccess = () => resolve(req.result)
    req.onerror   = () => reject(req.error)
  })
}

async function obtenerPendientes() {
  const db    = await abrirDB()
  const tx    = db.transaction(STORE_NAME, 'readonly')
  const store = tx.objectStore(STORE_NAME)
  return new Promise((resolve, reject) => {
    const req = store.getAll()
    req.onsuccess = () => resolve(req.result.filter(r => !r.sincronizado && !r.conflicto))
    req.onerror   = () => reject(req.error)
  })
}

async function marcarSincronizado(id) {
  const db    = await abrirDB()
  const tx    = db.transaction(STORE_NAME, 'readwrite')
  const store = tx.objectStore(STORE_NAME)
  return new Promise((resolve, reject) => {
    const req = store.get(id)
    req.onsuccess = () => {
      const item = req.result
      if (item) { item.sincronizado = true; store.put(item) }
      resolve()
    }
    req.onerror = () => reject(req.error)
  })
}

async function marcarConflicto(id) {
  const db    = await abrirDB()
  const tx    = db.transaction(STORE_NAME, 'readwrite')
  const store = tx.objectStore(STORE_NAME)
  return new Promise((resolve, reject) => {
    const req = store.get(id)
    req.onsuccess = () => {
      const item = req.result
      if (item) { item.conflicto = true; store.put(item) }
      resolve()
    }
    req.onerror = () => reject(req.error)
  })
}

// ── Detectar si la request es una mutation de acceso manual ───────────────

function esMutationAccesoManual(body) {
  try {
    const parsed = JSON.parse(body)
    return parsed.query && parsed.query.includes('registrarAccesoManual')
  } catch {
    return false
  }
}

function extraerPlaca(body) {
  try {
    return JSON.parse(body)?.variables?.input?.placa ?? null
  } catch {
    return null
  }
}

// ── Interceptar fetch ─────────────────────────────────────────────────────

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  const esGraphQL = url.pathname.endsWith('/graphql/')

  if (!esGraphQL || event.request.method !== 'POST') return

  event.respondWith(handleGraphQL(event.request))
})

async function handleGraphQL(request) {
  const clone  = request.clone()
  const body   = await clone.text()
  const esMuta = esMutationAccesoManual(body)

  // Guardar el token JWT del request para poder sincronizar después
  const authHeader = request.headers.get('Authorization')
  const headers    = authHeader ? { Authorization: authHeader } : {}

  // Si la red está disponible → flujo normal
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(8000) })
    if (esMuta && response.ok) {
      const clients = await self.clients.matchAll()
      clients.forEach(c => c.postMessage({ tipo: 'acceso_registrado_online' }))
    }
    return response
  } catch {
    // Sin red — solo guardar si es mutation de acceso manual
    if (esMuta) {
      const placa = extraerPlaca(body)
      await guardarPendiente({ body, url: request.url, headers })

      const pendientes = await obtenerPendientes()
      const clients = await self.clients.matchAll()
      clients.forEach(c => c.postMessage({
        tipo: 'acceso_offline_guardado',
        pendientes: pendientes.length,
      }))

      // Respuesta simulada — la UI muestra confirmación al guardia
      return new Response(JSON.stringify({
        data: {
          registrarAccesoManual: {
            placaVehiculo: placa,
            metodoAcceso:  'offline',
            tipo:          null,
          },
        },
        extensions: { offline: true },
      }), { headers: { 'Content-Type': 'application/json' } })
    }

    // Para otras queries offline → error normal
    return new Response(
      JSON.stringify({ errors: [{ message: 'Sin conexión a internet' }] }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  }
}

// ── Mensajes desde el hook ────────────────────────────────────────────────

self.addEventListener('message', async event => {
  const tipo = event.data?.tipo
  if (tipo === 'sync_ahora') {
    await sincronizarPendientes()
  }
  if (tipo === 'leer_pendientes') {
    const pendientes = await obtenerPendientes()
    const clients = await self.clients.matchAll()
    clients.forEach(c => c.postMessage({
      tipo:       'pendientes_count',
      pendientes: pendientes.length,
    }))
  }
})

self.addEventListener('online', () => { sincronizarPendientes() })

// ── Sincronización cuando regresa la red ─────────────────────────────────

async function sincronizarPendientes() {
  let pendientes
  try { pendientes = await obtenerPendientes() } catch { return }
  if (!pendientes.length) return

  // Ordenar por timestamp para respetar el orden original
  pendientes.sort((a, b) => a.timestamp - b.timestamp)

  let sincronizados = 0

  for (const item of pendientes) {
    try {
      const resp = await fetch(item.url, {
        method:  'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(item.headers ?? {}),   // incluye el JWT original
        },
        body: item.body,
      })

      if (resp.ok) {
        const data = await resp.json()

        // Detectar conflictos de estado (ya adentro / ya afuera)
        // → marcar como resuelto para no reintentar
        const tieneConflicto = data.errors?.some(err =>
          ERRORES_CONFLICTO.some(p => err.message?.toLowerCase().includes(p))
        )
        if (tieneConflicto) {
          await marcarConflicto(item.id)
          sincronizados++
        } else if (!data.errors?.length) {
          await marcarSincronizado(item.id)
          sincronizados++
        }
        // Si hay otro tipo de error → dejar pendiente para reintentar
      }
      // Si resp no es ok (ej: 401 token expirado) → dejar pendiente
    } catch { /* sin red todavía — seguir con el siguiente */ }
  }

  if (sincronizados > 0) {
    const clients = await self.clients.matchAll()
    clients.forEach(c => c.postMessage({ tipo: 'sync_completada', sincronizados }))
  }
}

// ── Instalación y activación ──────────────────────────────────────────────

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim())
})
