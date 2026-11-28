// nav.js – ren navigeringslogik för Bakåt (samma mönster som Task buddy). Ingen DOM, ingen lagring: testas i Node
// (tools/tests/nav.node.mjs). Lager, översta först: stapel (bar), program i planen (prog), en zons dygn (zone), dagsvy (day), redigera program (pedit).
export function topLayer(S) {
  if (S.bar) return 'bar';
  if (S.prog) return 'prog';
  if (S.zone) return 'zone';
  if (S.day) return 'day';
  if (S.pedit) return 'pedit';
  return null;
}
export const layerDepth = (S) => (S.bar ? 1 : 0) + (S.prog ? 1 : 0) + (S.zone ? 1 : 0) + (S.day ? 1 : 0) + (S.pedit ? 1 : 0);
// Stänger det översta lagret. true om något stängdes.
export function closeTop(S) {
  const l = topLayer(S);
  if (l === 'bar') S.bar = null;
  else if (l === 'prog') S.prog = null;
  else if (l === 'zone') S.zone = null;
  else if (l === 'day') S.day = null;
  else if (l === 'pedit') S.pedit = null;
  return l !== null;
}
