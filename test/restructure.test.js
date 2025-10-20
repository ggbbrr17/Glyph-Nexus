import { expect } from 'chai';
import { makeNodeTemplate } from '../src/core/glyph_protocol.js';
import { mergeNodes, splitNode, evaluateFitness } from '../src/core/node_restructure.js';

describe('Node restructure operators', () => {
  it('mergeNodes produces a composite node and preserves connections', () => {
    const a = makeNodeTemplate({ id: 'a', intent: 'optimize flow', context: 'c1', symbol: 'A' });
    const b = makeNodeTemplate({ id: 'b', intent: 'optimize flow', context: 'c1', symbol: 'B' });
    a.data.connections.push('x');
    b.data.connections.push('y');
    const m = mergeNodes(a,b);
    expect(m).to.have.property('id');
    expect(m.type).to.equal('composite');
    expect(m.data.connections).to.include('x');
    expect(m.data.connections).to.include('y');
  });

  it('splitNode returns two nodes with distinct ids', () => {
    const n = makeNodeTemplate({ id: 'n', intent: 'this is a long intent to force splitting', context: 'ctx' });
    const [L,R] = splitNode(n);
    expect(L.id).to.not.equal(R.id);
    expect(L.meta.parents).to.include('n');
  });

  it('evaluateFitness returns a numeric score object', () => {
    const n = makeNodeTemplate({ id: 'f', intent: 'test', context: 'ctx' });
    const res = evaluateFitness(n, { coherence: 1.0, redundancyPenalty: 0.5 });
    expect(res).to.be.an('object');
    expect(res).to.have.property('score');
  });
});
