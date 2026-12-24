function keyPart(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
}

function escapeLatex(value) {
  return value.replace(/[\\{}$&#%_~^–—]/g, char => ({
    '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}',
    '–': '--', '—': '---',
  })[char] ?? `\\${char}`);
}

export function formatBibtex({ title, authors, venue, award, sortDate, citation = {} }) {
  const { type = 'inproceedings', year = award?.match(/\b\d{4}\b/)?.[0] ?? sortDate?.slice(0, 4), ...details } = citation;
  const firstSurname = authors[0].trim().split(/\s+/).at(-1);
  const titleWord = title.replace(/^(a|an|the)\s+/i, '').split(/[:\s]/, 1)[0];
  const key = `${keyPart(firstSurname)}${year ?? ''}${keyPart(titleWord)}`;
  const venueField = { article: 'journal', inproceedings: 'booktitle' }[type];
  const fields = {
    title: `{${escapeLatex(title)}}`,
    author: escapeLatex(authors.join(' and ')),
    ...(venueField && { [venueField]: escapeLatex(venue) }),
    year,
    ...details,
  };

  const entries = Object.entries(fields)
    .filter(([field, value]) => field !== 'url' && value !== undefined && value !== '')
    .map(([field, value]) => `  ${field} = {${value}}`);
  return `@${type}{${key},\n${entries.join(',\n')}\n}`;
}
