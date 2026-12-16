// nav.js – ren navigeringslogik för Bakåt (samma mönster som Task buddy). Ingen DOM, ingen lagring: testas i Node
// (tools/tests/nav.node.mjs). Lager, översta först: stapel (bar), en zons dygn (zone), dagsvy (day). (Programmen togs bort 2026-12-16.)
export function topLayer(S) {
  if (S.bar) return 'bar';
  if (S.zone) return 'zone';
  if (S.day) return 'day';
  return null;
}
export const layerDepth = (S) => (S.bar ? 1 : 0) + (S.zone ? 1 : 0) + (S.day ? 1 : 0);
// Stänger det översta lagret. true om något stängdes.
export function closeTop(S) {
  const l = topLayer(S);
  if (l === 'bar') S.bar = null;
  else if (l === 'zone') S.zone = null;
  else if (l === 'day') S.day = null;
  return l !== null;
}
