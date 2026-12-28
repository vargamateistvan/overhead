import constellationInfo from '../catalog/constellation-info.json'
import labelCatalog from '../catalog/constellation-labels.json'

type InfoRecord = {
  genitive: string
  abbrev: string
  hemisphere: string
  zodiac?: boolean
  description: string
  notable?: string
}

const byId = constellationInfo as Record<string, InfoRecord>
const nameById = new Map((labelCatalog as { id: string; name: string }[]).map((r) => [r.id, r.name]))

export function constellationName(abbrev: string | undefined): string | undefined {
  if (!abbrev) return undefined
  return nameById.get(abbrev) ?? abbrev
}

export function getConstellationInspector(
  abbrev: string,
  name: string,
): Pick<InfoRecord, 'description' | 'notable'> & {
  subtitle: string
  details: { label: string; value: string }[]
} {
  const row = byId[abbrev]
  const details: { label: string; value: string }[] = [
    { label: 'Abbreviation', value: row?.abbrev ?? abbrev },
    { label: 'Genitive', value: row?.genitive ?? `${name} (Latin genitive unknown)` },
    { label: 'Hemisphere', value: row?.hemisphere ?? '—' },
  ]
  if (row?.zodiac) details.push({ label: 'Zodiac', value: 'Yes' })
  if (row?.notable) details.push({ label: 'Highlights', value: row.notable })
  return {
    subtitle: row?.zodiac
      ? `Zodiac · ${row.hemisphere} sky`
      : `Constellation · ${row?.hemisphere ?? 'celestial'} sky`,
    description:
      row?.description ??
      `${name} is one of the 88 IAU constellations. Its stick figure appears when its stars are above your horizon.`,
    details,
  }
}