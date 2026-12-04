function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(date)
}

const strip = (html = '') =>
  String(html)
    .replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * Reads the conventions written in a SoI news text (TaxonWorks):
 *
 *   #publication                                  first line → a Publication
 *   #event, or a Date: line                       → an Event
 *   Date: 12–14 June 2027 · Fiera di Primiero     date badge (+ place) on the card
 *   (anything else is News)
 *   Reference: Sommaggio D. et al. (2026) · Zootaxa 5555: 1–20     optional, for publications
 *
 * These lines are taken out of the text shown to readers. Also picked up: the first
 * image (card picture), the first DOI link and the first PDF link (buttons).
 */
export function parseNewsBody(html = '') {
  let body = String(html || '')

  // #publication (or "# publication", which Markdown turns into a heading)
  let kind = 'news'
  const tag = /(<p>\s*)?#\s?publication\b\s*(<br\s*\/?>|\n)?|<h1[^>]*>\s*publication\s*<\/h1>/i
  if (tag.test(body)) {
    kind = 'publication'
    body = body.replace(tag, (m, p) => (p ? '<p>' : ''))
  }

  // #event (also implied by a Date: line)
  const evTag = /(<p>\s*)?#\s?event[oi]?\b\s*(<br\s*\/?>|\n)?|<h1[^>]*>\s*eventi?o?\s*<\/h1>/i
  let eventTag = false
  if (kind === 'news' && evTag.test(body)) {
    eventTag = true
    body = body.replace(evTag, (m, p) => (p ? '<p>' : ''))
  }

  // a "Label: value" line, alone in its paragraph or on its own line inside one
  const takeLine = (label) => {
    const re = new RegExp(`(<p>\\s*|\\n|<br\\s*/?>)\\s*${label}\\s*:\\s*([^<\\n]+?)\\s*(?=</p>|\\n|<br|$)`, 'i')
    const m = body.match(re)
    if (!m) return null
    body = body.replace(re, (all, lead) => (lead.startsWith('<p') ? '<p>' : ''))
    return strip(m[2])
  }
  const dateLine = takeLine('(?:Date|Data)')
  const reference = takeLine('(?:Reference|Riferimento|Citation)')
  body = body.replace(/<p>\s*<\/p>/g, '').trim()

  let event = null
  if (dateLine) {
    const [when, ...rest] = dateLine.split(/\s+[·•|—–-]\s+/)
    event = { when: when.trim(), place: rest.join(' · ').trim() || null }
    const m = event.when.match(/(\d{1,2})(?:\s*[–-]\s*\d{1,2})?\s+([A-Za-zÀ-ú]+)\.?(?:\s+(\d{4}))?/)
    if (m) {
      event.day = event.when.match(/^\s*(\d{1,2}(?:\s*[–-]\s*\d{1,2})?)/)?.[1]?.replace(/\s+/g, '') || m[1]
      event.month = m[2].slice(0, 3)
      event.year = m[3] || null
    }
  }

  if (kind === 'news' && (event || eventTag)) kind = 'event'

  const image = body.match(/<img[^>]+src="([^"]+)"/i)?.[1] || null
  const links = [...body.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({ href: m[1], text: strip(m[2]) }))
  const doi =
    links.find((l) => /doi\.org\/10\./i.test(l.href))?.href ||
    (strip(body).match(/\b10\.\d{4,9}\/[^\s"<>]+[^\s"<>.,;)]/)?.[0] ? `https://doi.org/${strip(body).match(/\b10\.\d{4,9}\/[^\s"<>]+[^\s"<>.,;)]/)[0]}` : null)
  const pdf = links.find((l) => /\.pdf($|\?)/i.test(l.href) || /^pdf$/i.test(l.text))?.href || null

  return { kind, event, reference, image, doi, pdf, html: body, excerpt: strip(body.replace(/<img[^>]*>/gi, '')) }
}

export function makeNews(data = {}) {
  const parsed = parseNewsBody(data.body_html)
  const when = new Date(data.display_start || data.created_at)
  return {
    id: data.id,
    title: data.title,
    content: parsed.html,
    excerpt: parsed.excerpt,
    kind: parsed.kind, // 'publication' | 'event' | 'news'
    event: parsed.event, // { when, place, day, month, year } or null
    reference: parsed.reference,
    image: parsed.image,
    doi: parsed.doi,
    pdf: parsed.pdf,
    type: data.type.split('::').pop(),
    creator: data.creator,
    updater: data.updater,
    date: when,
    createdAt: formatDate(when),
    updatedAt: formatDate(new Date(data.updated_at))
  }
}
