import fs from 'fs/promises';
const PATH = './data/nodes.json';

export async function loadNodes(path=PATH){
  try {
    const txt = await fs.readFile(path,'utf8');
    return JSON.parse(txt);
  } catch(e){
    return [];
  }
}

export async function saveNodes(nodes, path=PATH){
  await fs.mkdir('./data',{recursive:true});
  await fs.writeFile(path, JSON.stringify(nodes, null, 2), 'utf8');
}
