/* Akhada (c) 2026 Surya Karthik. net.js: two phones in one room.
   Supabase Realtime only introduces the phones (and relays as a fallback); fights run
   over a direct WebRTC link, so they cost nothing against the realtime quota and stay fast. */
const SB_URL = 'https://nlvcqphdosjwfamjsaga.supabase.co';
const SB_KEY = 'sb_publishable_q0YkCPtZ16bfa1-YDCk0BA__LFE3XN1';
const ICE = [{urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']}, {urls: 'stun:stun.cloudflare.com:3478'}];
const LOCAL = /[?&]local=1/.test(location.search);

export function makeNet(onMsg, onState) {
  const N = {
    me: Math.random().toString(36).slice(2, 10),
    peer: null, // the other phone's id
    host: false,
    room: '',
    mode: 'off', // off | wait | p2p | relay
    lat: 0.08 // one-way delay in seconds, kept fresh by pings
  };
  let iceQ = [],
    sig = null, sb = null, ch = null, pc = null, dr = null, du = null, p2pTimer = 0, hello = 0;

  const sigSend = p => sig && sig({...p, from: N.me});
  const state = m => {
    if (N.mode === m) return;
    N.mode = m;
    onState(m);
  };

  /* ---------- signalling channel ---------- */
  async function join() {
    if (LOCAL) {
      const bc = new BroadcastChannel('akhada-' + N.room);
      bc.onmessage = e => onSig(e.data);
      sig = p => bc.postMessage(p);
      N._bc = bc;
      return true;
    }
    for (let i = 0; i < 3; i++) {
      try {
        if (i) await new Promise(r => setTimeout(r, 1500 * i));
        const {createClient} = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
        sb = sb || createClient(SB_URL, SB_KEY, {realtime: {params: {eventsPerSecond: 20}}});
        if (ch) sb.removeChannel(ch);
        ch = sb.channel('akhada-' + N.room, {config: {broadcast: {self: false}}});
        ch.on('broadcast', {event: 'm'}, ({payload}) => onSig(payload));
        await new Promise((res, rej) => {
          const to = setTimeout(() => rej(new Error('timeout')), 9000);
          ch.subscribe(st => {
            if (st === 'SUBSCRIBED') clearTimeout(to), res();
            else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') clearTimeout(to), rej(new Error(st));
          });
        });
        sig = p => ch.send({type: 'broadcast', event: 'm', payload: p});
        return true;
      } catch {}
    }
    return false;
  }

  function onSig(m) {
    if (!m || m.from === N.me || (m.to && m.to !== N.me)) return;
    if (m.t === 'hi') {
      if (N.peer && N.peer !== m.from) {
        // room already has two phones
        if (N.host) sigSend({t: 'full', to: m.from});
        return;
      }
      if (N.host === !!m.host) return; // two hosts or two guests: ignore
      const fresh = !N.peer;
      N.peer = m.from;
      if (fresh) {
        sigSend({t: 'hi', host: N.host, to: m.from});
        if (N.host) startP2P(true);
        onMsg({t: 'joined'});
      }
    } else if (m.t === 'full') onMsg({t: 'full'});
    else if (m.t === 'sdp') {
      if (!N.peer) N.peer = m.from;
      onSdp(m.d);
    } else if (m.t === 'ice') {
      if (!m.c) return;
      if (pc && pc.remoteDescription) pc.addIceCandidate(m.c).catch(() => {});
      else iceQ.push(m.c);
    } else if (m.t === 'g') onMsg(m.p);
    else if (m.t === 'bye') onMsg({t: 'bye'});
  }

  /* ---------- direct link ---------- */
  function wire(c, reliable) {
    c.onmessage = e => {
      try {
        onMsg(JSON.parse(e.data));
      } catch {}
    };
    c.onopen = () => {
      if (dr && dr.readyState === 'open' && du && du.readyState === 'open') {
        clearTimeout(p2pTimer);
        state('p2p');
      }
    };
    c.onclose = () => N.mode === 'p2p' && fallback();
    if (reliable) dr = c;
    else du = c;
  }
  function startP2P(offer) {
    try {
      pc = new RTCPeerConnection({iceServers: ICE});
    } catch {
      return fallback();
    }
    pc.onicecandidate = e => e.candidate && sigSend({t: 'ice', to: N.peer, c: e.candidate.toJSON()});
    pc.onconnectionstatechange = () => {
      if (['failed', 'disconnected'].includes(pc.connectionState) && N.mode === 'p2p') fallback();
    };
    if (offer) {
      wire(pc.createDataChannel('r', {ordered: true}), true);
      wire(pc.createDataChannel('u', {ordered: false, maxRetransmits: 0}), false);
      pc.createOffer()
        .then(o => pc.setLocalDescription(o))
        .then(() => sigSend({t: 'sdp', to: N.peer, d: pc.localDescription.toJSON()}))
        .catch(fallback);
    } else pc.ondatachannel = e => wire(e.channel, e.channel.label === 'r');
    clearTimeout(p2pTimer);
    p2pTimer = setTimeout(() => N.mode !== 'p2p' && fallback(), 7000);
  }
  async function onSdp(d) {
    try {
      if (d.type === 'offer') {
        if (!pc) startP2P(false);
        await pc.setRemoteDescription(d);
        iceQ.splice(0).forEach(c => pc.addIceCandidate(c).catch(() => {}));
        const a = await pc.createAnswer();
        await pc.setLocalDescription(a);
        sigSend({t: 'sdp', to: N.peer, d: pc.localDescription.toJSON()});
      } else if (pc) {
        await pc.setRemoteDescription(d);
        iceQ.splice(0).forEach(c => pc.addIceCandidate(c).catch(() => {}));
      }
    } catch {
      fallback();
    }
  }
  function fallback() {
    if (N.mode === 'off') return;
    state('relay');
  }

  /* ---------- public ---------- */
  N.open = async (room, host) => {
    N.room = room;
    N.host = host;
    N.peer = null;
    state('wait');
    const ok = await join();
    if (!ok) {
      state('off');
      onMsg({t: 'nonet'});
      return;
    }
    clearInterval(hello);
    // keep saying hi until someone answers (they may open the link later)
    const hi = () => !N.peer && sigSend({t: 'hi', host: N.host});
    hi();
    hello = setInterval(hi, 1500);
  };
  // reliable: events that must arrive (hits, rounds). Otherwise: fast, may drop (movement)
  N.send = (p, reliable = true) => {
    if (!N.peer) return;
    if (N.mode === 'p2p') {
      const c = reliable ? dr : du;
      if (c && c.readyState === 'open') return c.send(JSON.stringify(p));
    }
    if (N.mode === 'relay' || N.mode === 'wait') sigSend({t: 'g', to: N.peer, p});
  };
  N.close = () => {
    try {
      sigSend({t: 'bye', to: N.peer});
    } catch {}
    clearInterval(hello);
    clearTimeout(p2pTimer);
    try {
      pc && pc.close();
    } catch {}
    pc = dr = du = null;
    iceQ = [];
    if (ch && sb) sb.removeChannel(ch);
    ch = null;
    if (N._bc) N._bc.close();
    N._bc = null;
    sig = null;
    N.peer = null;
    state('off');
  };
  return N;
}
