// GLYPH Protocol v0.1 - formato simbólico y utilidades
export function validateNode(node) {
  if (!node || typeof node !== 'object') return false;
  const required = ['id','type','symbol','data','meta'];
  return required.every(k => Object.prototype.hasOwnProperty.call(node,k));
}

export function scoreSemanticSimilarity(a, b) {
  // heurística básica: comparación entre 'intent' y 'context'
  if (!a || !b) return 0;
  const ai = (a.data?.intent || '').toString().toLowerCase();
  const bi = (b.data?.intent || '').toString().toLowerCase();
  if (!ai || !bi) return 0;
  const ta = new Set(ai.split(/\W+/));
  const tb = new Set(bi.split(/\W+/));
  let inter = 0;
  ta.forEach(t => { if (tb.has(t)) inter++; });
  return inter / Math.max(ta.size, tb.size, 1);
}

export function makeNodeTemplate({id, type='cognitive', symbol='?', intent='', context=''}) {
  return {
    id,
    type,
    symbol,
    data: { intent, context, connections: [] },
    meta: { created: Date.now(), version: 1 }
  };
}
