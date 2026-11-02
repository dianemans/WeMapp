export function formatDuration(minutes?: number) {
  if (minutes == null) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

export function formatPrice(price?: number, currency = 'EUR') {
  if (price == null) return ''
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(price)
  } catch {
    return `${price} ${currency}`
  }
}

export const parseNumber = (text: string) => {
  const n = Number(text.replace(',', '.'))
  return text.trim() === '' || Number.isNaN(n) ? undefined : n
}

export const excerpt = (text: string, max = 140) =>
  text.length > max ? `${text.slice(0, max).trimEnd()}…` : text
