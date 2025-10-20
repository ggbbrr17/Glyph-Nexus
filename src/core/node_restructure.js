import { scoreSemanticSimilarity, validateNode } from './glyph_protocol.js';
import { v4 as uuidv4 } from 'uuid';

export function mergeNodes(a, b){
  if (!validateNode(a) || !validateNode(b)) throw new Error('Invalid node');
  const id = uuidv4();
  const symbol = a.symbol === b.symbol ? a.symbol : a.symbol + b.symbol;
  const intent = [a.data.intent, b.data.intent].filter(Boolean).join(' | ');
  const context = [a.data.context, b.data.context].filter(Boolean).join(' || ');
  const connections = Array.from(new Set([...(a.data.connections||[]), ...(b.data.connections||[])]))
    .filter(idc => idc !== a.id && idc !== b.id);
  return {
    id,
    type: 'composite',
    symbol,
    data: { intent, context, connections },
    meta: { created: Date.now(), parents: [a.id, b.id], op: 'merge', version: Math.max(a.meta?.version||1, b.meta?.version||1) + 1 }
  };
}

export function splitNode(node, predicateLeft){
  const leftId = uuidv4();
  const rightId = uuidv4();
  const leftIntent = predicateLeft ? predicateLeft(node.data.intent) : (node.data.intent || '').split(' ').slice(0, Math.ceil((node.data.intent||'').split(' ').length/2)).join(' ');
  const rightIntent = (node.data.intent || '').replace(leftIntent,'').trim();
  const left = { id: leftId, type: node.type, symbol: node.symbol + 'ᶫ', data: { intent: leftIntent, context: node.data.context, connections: [] }, meta: { created: Date.now(), parents: [node.id], op: 'split' } };
  const right = { id: rightId, type: node.type, symbol: node.symbol + 'ᵣ', data: { intent: rightIntent, context: node.data.context, connections: [] }, meta: { created: Date.now(), parents: [node.id], op: 'split' } };
  return [left, right];
}

export function rewire(nodes, fromId, toId){
  return nodes.map(n => {
    const con = (n.data.connections||[]).map(c => c === fromId ? toId : c);
    return { ...n, data: { ...n.data, connections: con } };
  });
}

export function evaluateFitness(node, networkObjectives){
  let score = 0;
  const conIds = node.data.connections || [];
  const neighbors = node._neigh || [];
  let simSum = 0;
  for (const nb of neighbors){
    simSum += scoreSemanticSimilarity(node, nb);
  }
  const coherence = neighbors.length ? simSum / neighbors.length : 0.0;
  score += (networkObjectives.coherence || 1) * coherence;
  const uniqueCon = new Set(conIds);
  const redundancy = conIds.length ? 1 - (uniqueCon.size / conIds.length) : 0;
  score -= (networkObjectives.redundancyPenalty || 0.5) * redundancy;
  if (node.type === 'cognitive') score += (networkObjectives.cognitiveBoost || 0.2);
  return { score, coherence, redundancy };
}

export function restructureRound(nodes, objectives){
  const map = new Map(nodes.map(n => [n.id, n]));
  for (const n of nodes){
    n._neigh = (n.data.connections || []).map(cid => map.get(cid)).filter(Boolean);
  }

  const evaluations = nodes.map(n => ({ id: n.id, eval: evaluateFitness(n, objectives) }));
  evaluations.sort((a,b) => b.eval.score - a.eval.score);

  const ops = [];
  const top = nodes.slice(0, Math.min(10, nodes.length));
  for (let i=0;i<top.length;i++){
    for (let j=i+1;j<top.length;j++){
      const a = top[i], b = top[j];
      const sim = scoreSemanticSimilarity(a,b);
      if (sim > 0.6 && (a.data.connections.length + b.data.connections.length) < 20){
        ops.push({ op: 'merge', a: a.id, b: b.id, sim });
      }
    }
  }

  for (const n of nodes){
    const { coherence } = evaluateFitness(n, objectives);
    if (coherence < 0.1 && (n.data.intent || '').length > 60){
      ops.push({ op: 'split', id: n.id });
    }
  }

  return { evaluations, ops };
}
