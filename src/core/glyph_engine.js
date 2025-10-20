import { loadNodes, saveNodes } from '../store/node_store.js';
import { restructureRound, mergeNodes, splitNode } from './node_restructure.js';
import { makeNodeTemplate } from './glyph_protocol.js';
import { v4 as uuidv4 } from 'uuid';
import wsServer from '../server/websocket.js';

async function bootstrapDemo(){
  let nodes = await loadNodes().then(n=> n.length? n: null);
  if (!nodes || nodes.length === 0){
    nodes = [];
    for (let i=0;i<12;i++){
      const id = uuidv4();
      nodes.push(makeNodeTemplate({ id, intent: i%2? 'explore structure' : 'optimize flow', context: 'demo cluster ' + Math.floor(i/4), symbol: i%2? '∆':'⦿' }));
    }
    nodes[0].data.connections.push(nodes[1].id, nodes[2].id);
    nodes[1].data.connections.push(nodes[0].id, nodes[3].id);
    nodes[2].data.connections.push(nodes[0].id);
    await saveNodes(nodes);
  }

  console.log('Glyph-Nexus engine: arrancando demo...');
  wsServer.start();

  const objectives = { coherence: 1.0, redundancyPenalty: 0.6, cognitiveBoost: 0.25 };

  for (let tick=0; tick<5; tick++){
    console.log('\n--- TICK', tick);
    const { evaluations, ops } = restructureRound(nodes, objectives);
    console.table(evaluations.map(e => ({ id: e.id, score: e.eval.score.toFixed(3) })));
    console.log('Ops detectadas:', ops);

    for (const op of ops.slice(0,3)){
      if (op.op === 'merge'){
        const a = nodes.find(n=>n.id===op.a);
        const b = nodes.find(n=>n.id===op.b);
        const merged = mergeNodes(a,b);
        nodes = nodes.filter(n=> n.id !== a.id && n.id !== b.id);
        nodes.push(merged);
        nodes = nodes.map(n => ({ ...n, data: { ...n.data, connections: (n.data.connections||[]).map(c => (c===a.id||c===b.id)? merged.id : c) } }));
        console.log('Merge aplicado:', a.id, '+', b.id, '→', merged.id);
      }
      if (op.op === 'split'){
        const idx = nodes.findIndex(n=> n.id===op.id);
        if (idx>=0){
          const node = nodes[idx];
          const [L,R] = splitNode(node);
          nodes.splice(idx,1,L,R);
          console.log('Split aplicado a', node.id, '→', L.id, ',', R.id);
        }
      }
    }

    await saveNodes(nodes);
    wsServer.broadcast({ type: 'snapshot', tick, nodes });
  }

  console.log('Demo finalizado. Nodes guardados en ./data/nodes.json');
}

bootstrapDemo().catch(e=>{ console.error(e); process.exit(1); });
