/**
 * Hook de disponibilidad real de parqueo.
 *
 * Fuente primaria: evento WebSocket `disponibilidad_actualizada` — el backend
 * lo emite en tiempo real cada vez que cambia el estado de un espacio.
 * Fallback: polling GraphQL cada 60 s (antes era 15 s) por si el WS no conecta.
 */
import { useState, useEffect, useRef } from 'react'
import { useQuery, useApolloClient } from '@apollo/client'
import { DISPONIBILIDAD_ZONAS_QUERY } from '../graphql/queries/parqueos'

export interface DisponibilidadZona {
  id:               number
  nombre:           string
  descripcion:      string
  ubicacion:        string
  capacidadTotal:   number
  libres:           number
  sesionesActivas:  number
  enMantenimiento:  number
  porcentajeLibre:  number
  estado:           'disponible' | 'limitado' | 'saturado' | 'lleno' | 'sin_datos'
  colorEstado:      string
}

export interface AlertaSaturacion {
  zonaId:         number
  zonaNombre:     string
  estadoAnterior: string
  estadoNuevo:    string
  libres:         number
  timestamp:      number
}

export function useDisponibilidadZonas() {
  const client                        = useApolloClient()
  const [zonasPrev, setZonasPrev]    = useState<DisponibilidadZona[]>([])
  const [alertas,   setAlertas]      = useState<AlertaSaturacion[]>([])
  const wsRef                         = useRef<WebSocket | null>(null)
  const activeRef                     = useRef(true)

  const { data, loading, refetch } = useQuery(DISPONIBILIDAD_ZONAS_QUERY, {
    pollInterval: 60_000,   // fallback: refresca si el WS no llega
    fetchPolicy:  'network-only',
    notifyOnNetworkStatusChange: false,
  })

  const zonas: DisponibilidadZona[] = data?.disponibilidadZonas ?? []

  // Detectar cambios de estado para generar alertas visuales
  useEffect(() => {
    if (!zonas.length || !zonasPrev.length) {
      if (zonas.length) setZonasPrev(zonas)
      return
    }
    const nuevasAlertas: AlertaSaturacion[] = []
    zonas.forEach(z => {
      const prev = zonasPrev.find(p => p.id === z.id)
      if (!prev || prev.estado === z.estado) return
      const orden = ['disponible', 'limitado', 'saturado', 'lleno']
      const idxPrev  = orden.indexOf(prev.estado)
      const idxNuevo = orden.indexOf(z.estado)
      if (idxNuevo > idxPrev) {
        nuevasAlertas.push({
          zonaId:         z.id,
          zonaNombre:     z.nombre,
          estadoAnterior: prev.estado,
          estadoNuevo:    z.estado,
          libres:         z.libres,
          timestamp:      Date.now(),
        })
      }
    })
    if (nuevasAlertas.length) {
      setAlertas(prev => [...nuevasAlertas, ...prev].slice(0, 5))
    }
    setZonasPrev(zonas)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zonas])

  // Suscribirse al WebSocket de notificaciones para recibir disponibilidad en tiempo real
  useEffect(() => {
    activeRef.current = true

    function conectar() {
      if (!activeRef.current) return
      const token = localStorage.getItem('access_token')
      if (!token) return

      const WS_BASE = import.meta.env.VITE_WS_URI ?? 'ws://localhost:8000/ws/notificaciones/'
      const ws = new WebSocket(`${WS_BASE}?token=${token}`)

      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data)
          if (msg.tipo === 'disponibilidad_actualizada') {
            // El backend ya manda todos los datos de la zona — refrescamos Apollo
            // para que las vistas que leen `disponibilidadZonas` queden actualizadas.
            client.refetchQueries({ include: [DISPONIBILIDAD_ZONAS_QUERY] })
          }
        } catch { /* ignorar */ }
      }

      ws.onclose = () => {
        wsRef.current = null
        if (!activeRef.current) return
        setTimeout(conectar, 5000)   // reconectar en 5 s si se cae
      }

      ws.onerror = () => { /* onclose se dispara solo */ }
      wsRef.current = ws
    }

    conectar()

    return () => {
      activeRef.current = false
      wsRef.current?.close()
    }
  }, [client])

  const descartarAlerta = (zonaId: number) =>
    setAlertas(a => a.filter(al => al.zonaId !== zonaId))

  return { zonas, loading, alertas, descartarAlerta, refetch }
}
