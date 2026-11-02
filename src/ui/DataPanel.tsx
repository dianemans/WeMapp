import { useState } from 'react'
import { exportData, importData, parseExport, type ExportFile } from '../services/exportImport'
import type { TripData } from '../state/useTripData'

async function downloadExport() {
  const file = await exportData()
  const blob = new Blob([JSON.stringify(file)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), {
    href: url, download: `wemapp-${new Date().toISOString().slice(0, 10)}.json`,
  })
  link.click()
  URL.revokeObjectURL(url)
}

function ImportChoice({ file, onDone }: { file: ExportFile; onDone: (msg: string) => void }) {
  const run = async (mode: 'merge' | 'replace') => {
    if (mode === 'replace' && !confirm('Remplacer toutes tes données actuelles par ce fichier ?')) return
    try {
      await importData(file, mode)
      onDone(`${file.places.length} lieu(x) importé(s)`)
    } catch {
      onDone("L'import a échoué, tes données n'ont pas été modifiées")
    }
  }
  return (
    <div className="import-choice">
      <p>{file.places.length} lieux, {file.routes.length} trajets, {file.photos.length} photos dans ce fichier.</p>
      <button className="primary" onClick={() => run('merge')}>Fusionner avec mes données</button>
      <button className="ghost danger" onClick={() => run('replace')}>Tout remplacer</button>
    </div>
  )
}

export function DataPanel({ data, onClose }: { data: TripData; onClose: () => void }) {
  const [pending, setPending] = useState<ExportFile | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const pick = async (input: HTMLInputElement) => {
    const chosen = input.files?.[0]
    input.value = ''
    if (!chosen) return
    try { setPending(parseExport(await chosen.text())); setMessage(null) } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Fichier illisible')
    }
  }
  return (
    <aside className="side-panel" aria-label="Données">
      <header className="panel-header">
        <h3>Données</h3>
        <button className="icon" onClick={onClose} aria-label="Fermer">×</button>
      </header>
      <p className="muted">Tout est enregistré dans ce navigateur. Exporte régulièrement pour garder une sauvegarde ou passer sur un autre ordinateur.</p>
      <p>{data.places.length} lieux · {data.routes.length} trajets</p>
      <button className="primary" onClick={downloadExport}>Exporter (photos comprises)</button>
      <label className="ghost file-btn">Importer un fichier…
        <input type="file" accept="application/json,.json" hidden onChange={(e) => pick(e.target)} />
      </label>
      {pending && <ImportChoice file={pending} onDone={(msg) => { setPending(null); setMessage(msg) }} />}
      {message && <p className="status">{message}</p>}
    </aside>
  )
}
