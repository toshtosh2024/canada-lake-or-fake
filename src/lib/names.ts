const generic = /^(?:lakes?|lacs?|ponds?|étangs?)$/iu;

function words(name: string): string[] {
  return name.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function checkerName(input: string): string {
  const name = input.trim().replace(/\s+/gu, ' ');
  return !name || words(name.normalize('NFC')).some(word => generic.test(word)) ? name : name + ' Lake';
}

export function exactName(name: string): string {
  return name.normalize('NFC').toLowerCase().replace(/[\s'’‘ʼ]/gu, '');
}

export function distinctive(name: string): string {
  const tokens = words(name.normalize('NFC').replace(/\b[ld]['’‘ʼ]/giu, ' '));
  return tokens.filter(word => !generic.test(word) && !/^(du|de|des|la|le|the|of)$/u.test(word))
    .join(' ').normalize('NFD').replace(/\p{M}/gu, '');
}

/** Both arguments use the space-separated tokens returned by distinctive(). */
export function containsWords(part: string, query: string): boolean {
  return Boolean(query) && (' ' + part + ' ').includes(' ' + query + ' ');
}

interface Feature {
  id: string;
  name: string;
  status: { code: string };
  concise: { code: string };
  province: { code: string | number };
}

export function selectNearMisses(items: Feature[], query: string) {
  return items.filter(item => item.status.code === 'official' && containsWords(distinctive(item.name), query))
    .slice(0, 3).map(item => ({
      id: item.id, name: item.name, concise: item.concise.code, province: province(item.province.code),
    }));
}

export function searchTerm(name: string): string {
  return name.normalize('NFC').replace(/[^\p{L}\p{N}\s'’‘ʼ-]/gu, '').trim();
}

export function mapUrl(lat: number, lon: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=13/${lat}/${lon}`;
}

export function embedMapUrl([west, south, east, north]: readonly number[]): string {
  const dx = (east - west) * 0.3;
  const dy = (north - south) * 0.3;
  const bbox = [west - dx, south - dy, east + dx, north + dy];
  const params = new URLSearchParams({ bbox: bbox.join(','), layer: 'mapnik' });
  return 'https://www.openstreetmap.org/export/embed.html?' + params;
}

export const provinceCodes: Record<string, string> = {
  10: 'NL', 11: 'PE', 12: 'NS', 13: 'NB', 24: 'QC', 35: 'ON', 46: 'MB',
  47: 'SK', 48: 'AB', 59: 'BC', 60: 'YT', 61: 'NT', 62: 'NU',
};

export function province(code: string | number): string {
  return provinceCodes[code] ?? String(code);
}

export const geonames = 'https://geogratis.gc.ca/services/geoname/en/geonames';
export function searchUrl(query: string, limit: number): string {
  return geonames + '.json?q=' + encodeURIComponent(query) + '&num=' + limit;
}
