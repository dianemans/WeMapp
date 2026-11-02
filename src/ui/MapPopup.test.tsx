import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import type { Map as MapLibreMap } from 'maplibre-gl'

const live: FakePopup[] = []

/** Like MapLibre, appends the node to its own container, so a second popup takes it from the first. */
class FakePopup {
  content = document.createElement('div')
  setDOMContent(node: HTMLElement) { this.content.replaceChildren(node); return this }
  setLngLat() { return this }
  addTo() { live.push(this); return this }
  remove() { live.splice(live.indexOf(this), 1); return this }
  getElement() { return this.content }
}

vi.mock('maplibre-gl', () => ({ Popup: FakePopup }))

const { MapPopup } = await import('./MapPopup')

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const fakeMap = { getContainer: () => document.body, panBy: () => {} } as unknown as MapLibreMap

describe('MapPopup', () => {
  it('keeps its content inside the popup shown on the map under StrictMode', async () => {
    const root = createRoot(document.createElement('div'))
    await act(async () => {
      root.render(
        <StrictMode>
          <MapPopup map={fakeMap} lng={1} lat={2} onClose={() => {}}>
            <p>Lisbonne</p>
          </MapPopup>
        </StrictMode>,
      )
    })
    expect(live).toHaveLength(1)
    expect(live[0].content.textContent).toBe('Lisbonne')
    await act(async () => root.unmount())
    expect(live).toHaveLength(0)
  })
})
