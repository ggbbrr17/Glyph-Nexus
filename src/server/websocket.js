import { WebSocketServer } from 'ws';

let wss;

export default {
  start(port=8081){
    wss = new WebSocketServer({ port });
    wss.on('connection', socket => {
      socket.send(JSON.stringify({ type:'welcome', now: Date.now() }));
      socket.on('message', msg => {
        try {
          const p = JSON.parse(msg.toString());
          if (p.action === 'ping') socket.send(JSON.stringify({ type:'pong', at: Date.now() }));
        } catch(e){}
      });
    });
    console.log('WebSocket server running at ws://localhost:' + port);
  },
  broadcast(obj){
    if (!wss) return;
    const s = JSON.stringify(obj);
    for (const c of wss.clients){
      if (c.readyState === 1) c.send(s);
    }
  }
};
