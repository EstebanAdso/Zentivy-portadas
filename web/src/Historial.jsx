import { useEffect, useState } from 'react'
import { History, Loader2, Trash2 } from 'lucide-react'
import { MAX_HISTORIAL } from './historial.js'

const fecha = (ms) => new Date(ms).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

function Miniatura({ blob, horizontal }) {
  // La URL nace y muere en el mismo efecto: con useMemo, el doble montaje de StrictMode la revocaba y quedaba rota.
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!(blob instanceof Blob)) return undefined
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => { URL.revokeObjectURL(u); setUrl('') }
  }, [blob])
  return (
    <div className={`flex w-full items-center justify-center overflow-hidden rounded-lg bg-gray-100 ${horizontal ? 'aspect-video' : 'aspect-[9/16]'}`}>
      {url && <img src={url} alt="" className="h-full w-full object-contain" />}
    </div>
  )
}

export function PanelHistorial({ entradas, cargando, onAbrir, onBorrar, onBorrarTodo }) {
  const [confirmar, setConfirmar] = useState(false)
  useEffect(() => {
    if (!confirmar) return
    const t = setTimeout(() => setConfirmar(false), 4000)
    return () => clearTimeout(t)
  }, [confirmar])

  if (cargando) return <div className="flex justify-center py-10"><Loader2 size={28} className="animate-spin text-brand" /></div>
  if (!entradas.length) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-gray-500">
        <History size={28} className="text-gray-300" />
        <p>Aún no hay portadas guardadas.</p>
        <p className="text-xs">Cada vez que tocas «Descargar PNG» la portada queda aquí para volver a abrirla y editarla.</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-gray-500">Se guardan en este navegador las últimas {MAX_HISTORIAL}. Toca una para abrirla.</p>
        <button onClick={() => (confirmar ? (setConfirmar(false), onBorrarTodo()) : setConfirmar(true))}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${confirmar ? 'bg-red-600 text-white' : 'text-red-600 hover:bg-red-50'}`}>
          {confirmar ? '¿Seguro? Toca otra vez' : 'Borrar todo'}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 2xl:grid-cols-6">
        {entradas.map((e) => (
          <div key={e.id} className="group relative">
            <button onClick={() => onAbrir(e)} className="block w-full rounded-xl border border-gray-200 bg-white p-1.5 text-left hover:border-brand">
              <Miniatura blob={e.miniatura} horizontal={e.st?.width > e.st?.height} />
              <p className="mt-1.5 truncate px-0.5 text-[11px] font-semibold text-gray-800">{e.texto.replace(/\s+/g, ' ') || 'Sin texto'}</p>
              <p className="px-0.5 text-[11px] text-gray-500">{fecha(e.fecha)}</p>
            </button>
            <button onClick={() => onBorrar(e.id)} aria-label="Quitar del historial" title="Quitar del historial"
              className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-red-600 shadow hover:bg-red-50">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
