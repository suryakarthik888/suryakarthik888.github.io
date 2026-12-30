/* 18c-laptop-city.js — Laptop-only city: street of shops, buildings with real rooms, signs, balconies, trees, wires, people. Everything is instanced. */
if (FX && MAP.city) {
  const C = MAP.city,
    blr = C === 'blr',
    mum = C === 'mum',
    night = !!MAP.night,
    HW = TW / 2,
    WALL = HW + 4.7, // shop fronts start here, right behind the footpath
    tU = FX.time;
  let sd = 4242;
  const Q = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    qr = (a, b) => a + Q() * (b - a),
    qp = a => a[(Q() * a.length) | 0];
  const UP = new THREE.Vector3(0, 1, 0),
    I4 = new THREE.Matrix4(),
    qA = new THREE.Quaternion(),
    qB = new THREE.Quaternion(),
    eA = new THREE.Euler(),
    pA = new THREE.Vector3(),
    sA = new THREE.Vector3();
  /* place something inside a building/prop's own space: +z is the side facing the road */
  const at = (o, x, y, z, w = 1, h = 1, d = 1, ry = 0, rx = 0, rz = 0) => {
    const c = Math.cos(o.yaw),
      s = Math.sin(o.yaw);
    pA.set(o.x + x * c + z * s, o.y + y, o.z - x * s + z * c);
    qA.setFromAxisAngle(UP, o.yaw);
    if (ry || rx || rz) qA.multiply(qB.setFromEuler(eA.set(rx, ry, rz, 'YXZ')));
    return new THREE.Matrix4().compose(pA, qA, sA.set(w, h, d));
  };
  const batch = (geo, mat, list, {shadow = false, attrs = {}} = {}) => {
    if (!list.length) return null;
    geo = geo.clone();
    for (const k in attrs) {
      const n = list[0][attrs[k]].length;
      geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(e => e[attrs[k]])), n));
    }
    const im = new THREE.InstancedMesh(geo, mat, list.length),
      c = new THREE.Color();
    list.forEach((e, i) => {
      im.setMatrixAt(i, e.m);
      if (e.c) im.setColorAt(i, c.set(e.c));
    });
    im.castShadow = shadow;
    im.receiveShadow = true;
    im.frustumCulled = false;
    sc.add(im);
    return im;
  };

  /* ---------- where buildings stand ---------- */
  const old = [];
  sc.traverse(o => {
    if (o.isInstancedMesh && o.material.emissiveMap && o.geometry.type === 'BoxGeometry') old.push(o);
  });
  const front = [],
    crowdNear = (i, m) => crowds.some(c => Math.min(Math.abs(c.i - i), N - Math.abs(c.i - i)) * SEG < m),
    chevNear = (i, m) => CHEV.some(c => Math.min(Math.abs(c.i - i), N - Math.abs(c.i - i)) * SEG < m),
    flyNear = (x, z, m) =>
      FLY.some(f => {
        const dx = x - f.C.x,
          dz = z - f.C.z;
        return Math.abs(dx * f.A.x + dz * f.A.z) < f.L / 2 + 32 && Math.abs(dx * f.A.z - dz * f.A.x) < m;
      }),
    wet = (x, z, m) => MAP.coastZ && z > MAP.coastZ(x) - m,
    roadGap = (x, z) => {
      const j = nearest(x, z, null);
      return Math.hypot(T[j].p.x - x, T[j].p.z - z);
    };
  const hits = (a, b, pad) => {
    /* two turned rectangles overlap? */
    for (const o of [a, b])
      for (const k of [0, Math.PI / 2]) {
        const ax = Math.cos(o.yaw + k),
          az = -Math.sin(o.yaw + k),
          ext = q => {
            const c = Math.cos(q.yaw),
              s = Math.sin(q.yaw);
            return (Math.abs(c * ax - s * az) * q.w + Math.abs(s * ax + c * az) * q.d) / 2;
          };
        if (Math.abs((a.x - b.x) * ax + (a.z - b.z) * az) > ext(a) + ext(b) + pad) return false;
      }
    return true;
  };
  const paint = blr
      ? ['#d8cdb8', '#c9b8d6', '#b9d0cc', '#e0b59a', '#a9b7c9', '#d9d9d2', '#c7a78f', '#e3cf8f']
      : mum
        ? ['#d9c39a', '#cfae86', '#e2d6bd', '#b9a58c', '#c98f74', '#d8cfc0', '#a8b3a6']
        : ['#f0e2c6', '#f2c3a7', '#b8dbd4', '#f5efe2', '#e7b7b0', '#bcd3ea', '#f1d98f'],
    stops = [];
  for (const side of [-1, 1]) {
    let s = 6;
    while (s < N - 8) {
      const w = qr(7, 12),
        i = Math.round(s + w / 2 / SEG) % N,
        t = T[i],
        d = qr(8, 10),
        off = (WALL + d / 2 + qr(0, 0.5)) * side,
        o = {x: t.p.x + t.r.x * off, z: t.p.z + t.r.z * off, w, d, i, side};
      s += (w + (Q() < 0.14 ? qr(4, 9) : 0.15)) / SEG;
      o.yaw = Math.atan2(-t.r.x * side, -t.r.z * side);
      let ok = !flyNear(o.x, o.z, 8 + w / 2) && !wet(o.x, o.z, 30);
      const c = Math.cos(o.yaw),
        n = Math.sin(o.yaw);
      for (const a of [-0.5, 0, 0.5])
        for (const b of [-0.5, 0.5])
          if (ok) ok = roadGap(o.x + a * w * c + b * d * n, o.z - a * w * n + b * d * c) > HW + 4.05;
      if (ok) ok = !front.some(q => Math.hypot(q.x - o.x, q.z - o.z) < 20 && hits(q, o, -0.35));
      if (!ok) {
        s -= (w * 0.6) / SEG;
        continue;
      }
      o.y = t.p.y - 0.15;
      o.fl = 1 + ((Q() * (blr ? 4.4 : mum ? 4.6 : 3.6)) | 0);
      o.h = 4.1 + o.fl * 3.2 + 0.9;
      o.sty = Q() < 0.16 ? 1 : Q() < 0.55 ? 0 : 2;
      o.c = qp(paint);
      front.push(o);
    }
  }

  /* paving between the footpath and the shops */
  {
    const m = new THREE.MeshStandardMaterial({color: '#6d6a66', roughness: blr ? 0.45 : 0.9, envMapIntensity: 0.4});
    ribbon(HW + 3.75, HW + 5.7, 0.215, 0.2, 4, m);
    ribbon(-HW - 5.7, -HW - 3.75, 0.2, 0.215, 4, m);
  }

  /* ---------- buildings: concrete, glass and lit rooms you can look into ---------- */
  const litK = night ? 0.52 : 0.1;
  const facade = new THREE.MeshStandardMaterial({roughness: 0.85, envMapIntensity: night ? 0.75 : 0.6});
  facade.onBeforeCompile = s => {
    s.uniforms.fT = tU;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 aS;varying vec3 vP,vNl,vCam,vDm,vTw;flat varying vec4 vS;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
mat3 fm=mat3(instanceMatrix);vec3 fs=vec3(length(fm[0]),length(fm[1]),length(fm[2]));
mat3 fr=mat3(fm[0]/fs.x,fm[1]/fs.y,fm[2]/fs.z);
vP=position*fs;vDm=fs;vNl=normal;vS=aS;vCam=(cameraPosition-instanceMatrix[3].xyz)*fr;
vTw=fr*(abs(normal.z)>.5?vec3(sign(normal.z),0.,0.):vec3(0.,0.,-sign(normal.x)));`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vP,vNl,vCam,vDm,vTw;flat varying vec4 vS;uniform float fT;
float h1(float a){return fract(sin(a*127.1)*43758.5453);}
float h2(vec2 a){vec3 q=fract(vec3(a.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vno(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float bx(float x,float a,float b,float e){return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));}
float gR,gM;vec2 gN;vec3 gE;
/* looks through a window into a small fake room */
vec3 room(vec2 o,vec2 sz,vec3 r,float D,float k,vec3 wall,vec3 lamp){
 vec3 t3=vec3((r.x>0.?sz.x-o.x:o.x)/max(abs(r.x),1e-3),(r.y>0.?sz.y-o.y:o.y)/max(abs(r.y),1e-3),D/max(r.z,1e-3));
 float t=min(t3.x,min(t3.y,t3.z));vec3 q=vec3(o,0.)+r*t;vec3 c;
 if(t==t3.z){c=wall;float a=h1(k+3.);c=mix(c,vec3(h1(k+5.),h1(k+6.),h1(k+7.))*.7,bx(q.x,sz.x*(.15+a*.3),sz.x*(.45+a*.4),.02)*bx(q.y,sz.y*.45,sz.y*.78,.02));c=mix(c,wall*.35,step(q.y,sz.y*.32)*step(.4,h1(k+9.)));}
 else if(t==t3.y){c=r.y>0.?vec3(.8)+vec3(5.)*bx(q.x,sz.x*.25,sz.x*.75,.04)*bx(q.z,D*.35,D*.45,.04):vec3(.28,.2,.15);}
 else c=wall*.78;
 vec3 L=q-vec3(sz.x*.5,sz.y*.9,D*.4);c*=1.5/(1.+dot(L,L)*.28);
 vec2 p2=o+r.xy*(D*.5/max(r.z,1e-3));float hx=sz.x*(.25+h1(k+11.)*.5);
 float man=max(1.-smoothstep(.26,.3,length((p2-vec2(hx,.75))*vec2(1.,.42))),1.-smoothstep(.13,.16,length(p2-vec2(hx,1.6))));
 c*=1.-.82*man*step(.62,h1(k+13.));
 return c*lamp;}
void facadeAt(inout vec3 alb){
 alb*=${night ? '.58' : '.95'};gR=.86;gM=0.;gN=vec2(0.);gE=vec3(0.);
 vec3 n=vNl;float W;vec2 p;vec3 tl;
 float grime=vno(vP.xz*.7+vP.y*.3+vS.y*50.);
 if(n.y>.5){alb*=.35+.2*vno(vP.xz*2.);gR=${blr ? '.3' : '.9'};return;}
 if(abs(n.z)>.5){tl=vec3(sign(n.z),0.,0.);W=vDm.x;}else{tl=vec3(0.,0.,-sign(n.x));W=vDm.z;}
 p=vec2(dot(vP,tl)+W*.5,vP.y);
 vec3 V=normalize(vP-vCam);vec3 rd=vec3(dot(V,tl),V.y,max(-dot(V,n),.02));
 float dist=length(vP-vCam),sty=vS.x,g0=vS.z,fh=sty>.5&&sty<1.5?3.5:3.2,want=sty<.5?3.3:sty<1.5?1.9:2.7;
 float nb=max(1.,floor(W/want)),bw=W/nb,H=vDm.y;
 float fw=max(fwidth(p.x),fwidth(p.y)),e=max(.012,fw*.7);
 float farK=smoothstep(.35,1.3,fw);
 vec2 cell;vec2 f;vec4 w;bool shop=p.y<g0;float D=4.2;vec2 sz;
 float topY=g0+floor((H-.7-g0)/fh)*fh;
 if(shop){nb=max(1.,floor(W/3.6));bw=W/nb;cell=vec2(floor(p.x/bw),-1.);f=vec2(p.x-cell.x*bw,p.y-.35);w=vec4(.18,bw-.18,.02,2.75);sz=vec2(bw,2.9);D=5.;}
 else{cell=vec2(floor(p.x/bw),floor((p.y-g0)/fh));f=vec2(p.x-cell.x*bw,p.y-g0-cell.y*fh);sz=vec2(bw,fh);
  w=sty<.5?vec4(.5,bw-.5,.85,2.6):sty<1.5?vec4(.05,bw-.05,.28,fh-.06):vec4(.62,bw-.62,.8,2.45);}
 float id=h2(cell+vS.y*vec2(91.7,37.3)+floor(n.xz*3.+.5)*7.);
 float win=bx(f.x,w.x,w.y,e)*bx(f.y,w.z,w.w,e);if(!shop&&p.y>topY)win=0.;
 vec2 c=vec2((w.x+w.y)*.5,(w.z+w.w)*.5);
 float fr=1.-bx(f.x,w.x+.07,w.y-.07,e)*bx(f.y,w.z+.07,w.w-.07,e);
 fr=max(fr,bx(f.x,c.x-.035,c.x+.035,e));if(sty>1.5&&!shop)fr=max(fr,bx(f.y,w.w-.55,w.w-.49,e));
 fr*=win*(1.-farK);
 /* wall: paint, dirt, rain streaks, floor bands */
 float pl=vno(p*5.+vS.y*9.),st=vno(vec2(p.x*2.6+vS.y*40.,p.y*.16));
 vec3 wall=alb*(.78+.22*pl)*(1.-.42*smoothstep(.45,.9,st))*(.72+.28*smoothstep(0.,3.,p.y));
 float band=shop?0.:bx(f.y,-.02,.2,e)+bx(f.y,fh-.04,fh+.2,e);
 wall=mix(wall,alb*1.12,clamp(band,0.,1.)*.75*(1.-farK));
 float sill=shop?0.:bx(f.x,w.x-.12,w.y+.12,e)*(bx(f.y,w.z-.14,w.z,e)+(sty>1.5?bx(f.y,w.w+.02,w.w+.16,e):0.));
 wall=mix(wall,alb*1.25,clamp(sill,0.,1.)*(p.y>topY?0.:1.)*(1.-farK));
 wall*=1.-.35*(shop?0.:bx(f.x,w.x-.05,w.y+.05,.05)*smoothstep(w.z-1.,w.z-.1,f.y)*step(f.y,w.z-.1))*st;
 gN.x=(bx(f.x,w.x-.1,w.x+.04,e)-bx(f.x,w.y-.04,w.y+.1,e))*win*.8;
 gN.y=(bx(f.y,.1,.22,e)-bx(f.y,-.02,.08,e))*(shop?0.:1.)*.9;
 float nk=(1.-smoothstep(12.,45.,dist));
 gN+=vec2(vno(p*14.+vec2(.4,0.))-vno(p*14.),vno(p*14.+vec2(0.,.4))-vno(p*14.))*.5*nk*(1.-win);
 gR=mix(${blr ? '.55' : '.86'},.4,clamp(band,0.,1.)*.3);
 vec3 lampC=mix(vec3(1.,.66,.34),vec3(.72,.88,1.),step(.62,h1(id*17.)));lampC=mix(lampC,vec3(1.,.42,.7),step(.93,h1(id*23.)));
 vec3 inW=mix(vec3(.85,.75,.58),vec3(h1(id*3.),h1(id*5.)*.8+.2,h1(id*7.)),.4);
 float lit=shop?step(.16,id):step(1.-${litK.toFixed(2)},id);
 vec3 rm=room(clamp(vec2(f.x,f.y),vec2(0.),sz),sz,rd,D,id*61.,inW,lampC)*lit*(shop?${night ? '2.1' : '.8'}:${night ? '1.35' : '.55'})*(.65+.6*h1(id*31.));
 /* curtains */
 float cu=h1(id*41.);if(!shop){float cl=(w.y-w.x)*(cu>.5?.18+.3*h1(id*43.):.0);float cm=max(step(f.x,w.x+cl),step(w.y-cl*.8,f.x));
  vec3 cc=mix(vec3(.9,.8,.62),vec3(h1(id*47.),h1(id*53.),h1(id*59.)),.55)*(.65+.35*sin(f.x*42.));rm=mix(rm,cc*lampC*lit*.5,cm);if(sty>.5&&sty<1.5)rm=mix(rm,vec3(.75,.85,1.)*lit*.45,step(.7,cu)*step(.5,fract(f.y*9.)));}
 vec3 gl=sty>.5&&sty<1.5?vec3(.2,.27,.36):vec3(.03,.045,.06);float gm=sty>.5&&sty<1.5?.82:.2;
 if(shop&&lit<.5){/* shutter down */ float sh=.5+.5*sin(f.y*42.);gl=mix(vec3(.2,.24,.28),vec3(h1(id*71.),h1(id*73.),h1(id*79.)),.35)*(.6+.4*sh);gm=.55;gN.y+=(sh-.5)*win*nk;}
 /* far away: keep a clean average so windows never shimmer */
 float cov=(w.y-w.x)*(w.w-w.z)/(bw*fh);
 vec3 avg=lampC*lit*${night ? '.42' : '.12'};
 rm=mix(rm,avg,smoothstep(.12,.5,fw));
 float g=win*(1.-fr);
 alb=mix(mix(wall,vec3(.13,.14,.15),fr),gl,g);
 gR=mix(gR,(shop&&lit<.5)?.45:.07,g);gM=mix(0.,gm,g)*(1.-lit*.7);
 gE=rm*g;
 /* light from the shops spills up the wall */
 if(g0>0.)gE+=alb*mix(vec3(1.,.62,.32),vec3(1.,.35,.6),h1(vS.y*7.))*exp(-max(p.y-2.6,0.)*.55)*(1.-win)*${night ? '.42' : '0.'};
}`
      )
      .replace('#include <color_fragment>', '#include <color_fragment>\nfacadeAt(diffuseColor.rgb);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
normal=normalize(normal+(viewMatrix*vec4(vTw,0.)).xyz*gN.x+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*gN.y);`
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;');
  };
  const cube = new THREE.BoxGeometry(1, 1, 1);
  cube.translate(0, 0.5, 0);
  const blds = [],
    back = [],
    c0 = new THREE.Color();
  for (const im of old) {
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, I4);
      I4.decompose(pA, qA, sA);
      eA.setFromQuaternion(qA, 'YXZ');
      const b = {x: pA.x, y: pA.y, z: pA.z, yaw: eA.y, w: sA.x, h: sA.y, d: sA.z};
      if (front.some(f => Math.hypot(f.x - b.x, f.z - b.z) < 24 && hits(f, b, 0.2))) continue;
      b.sty = b.h > 28 ? (Q() < 0.62 ? 1 : 0) : Q() < 0.3 ? 1 : Q() < 0.6 ? 0 : 2;
      b.c = b.sty === 1 ? qp(['#8f9aa8', '#a7adb5', '#767f8c', '#b3aca0']) : qp(paint);
      back.push(b);
    }
    sc.remove(im);
  }
  for (const b of front) blds.push({m: at(b, 0, 0, 0, b.w, b.h, b.d), c: b.c, s: [b.sty, Q(), 3.9, 0]});
  for (const b of back) blds.push({m: at(b, 0, 0, 0, b.w, b.h, b.d), c: b.c, s: [b.sty, Q(), 0, 0]});
  batch(cube, facade, blds, {attrs: {aS: 's'}});

  /* ---------- parts bolted on to buildings ---------- */
  const bx = [], // painted boxes
    mt = [], // metal boxes
    cy = [], // cylinders
    rails = [],
    cloth = [],
    signs = [],
    blades = [],
    ads = [],
    glow = [];
  const box = (o, x, y, z, w, h, d, c, l = bx, ...r) => l.push({m: at(o, x, y, z, w, h, d, ...r), c});
  const neon = ['#ff3d7f', '#22c8ff', '#ffb020', '#35e07a', '#ff5a36', '#b36bff'];
  for (const b of front) {
    const zf = b.d / 2,
      W = b.w;
    /* sign board across the shop, awning under it */
    const n = W > 9.4 ? 2 : 1,
      sw = W / n;
    for (let k = 0; k < n; k++) {
      const x = -W / 2 + sw * (k + 0.5),
        id = (Q() * 32) | 0;
      box(b, x, 3.14, zf + 0.16, sw - 0.25, 1.02, 0.3, '#1b1d21', mt);
      signs.push({m: at(b, x, 3.65, zf + 0.33, sw - 0.42, 0.88, 1), u: [(id % 4) / 4, ((id / 4) | 0) / 8]});
      if (Q() < 0.6)
        box(
          b,
          x,
          2.86,
          zf + 0.72,
          sw - 0.5,
          0.05,
          1.35,
          qp(['#c0392b', '#1f7a3a', '#2f6fe0', '#e0a21a', '#7b4bd6', '#e8e4da']),
          bx,
          0,
          0.24
        );
      if (night)
        glow.push({
          m: at(b, x, 0.4, zf + 1.6, sw * 1.35, 1, 5.2),
          c: qp(['#ffb066', '#ffb066', '#ff8fb8', '#9fd4ff', '#ffd28a'])
        });
    }
    /* upper floors: balconies with see-through grills, washing, AC boxes, pipes */
    const fl = Math.floor((b.h - 0.7 - 3.9) / (b.sty === 1 ? 3.5 : 3.2));
    if (b.sty !== 1)
      for (let f = 0; f < fl; f++) {
        const y = 3.9 + f * 3.2;
        if (Q() < 0.62) {
          const bw = W > 9 && Q() < 0.5 ? W * 0.44 : W - 0.5,
            x = bw < W * 0.6 ? (Q() < 0.5 ? -1 : 1) * W * 0.25 : 0;
          box(b, x, y - 0.02, zf + 0.55, bw, 0.16, 1.15, '#b9b4aa');
          rails.push({
            m: at(b, x, y + 0.62, zf + 1.1, bw, 0.95, 1),
            c: qp(['#2a2f36', '#3b2a22', '#20402f', '#e6e2d8'])
          });
          for (const s of [-1, 1])
            rails.push({m: at(b, x + (s * bw) / 2, y + 0.62, zf + 0.55, 1.1, 0.95, 1, Math.PI / 2), c: '#2a2f36'});
          if (Q() < 0.55)
            cloth.push({
              m: at(b, x + qr(-0.2, 0.2) * bw, y + 1.75, zf + 1.02, Math.min(3.4, bw * 0.7), 0.95, 1),
              u: [((Q() * 2) | 0) / 2, 0]
            });
          if (Q() < 0.6) {
            cy.push({m: at(b, x + bw * 0.38, y + 0.14, zf + 0.85, 0.3, 0.32, 0.3), c: '#a4552f'});
            box(b, x + bw * 0.38, y + 0.42, zf + 0.85, 0.42, 0.42, 0.42, '#2f7a3b', bx, 0.6);
          }
        } else if (Q() < 0.75) box(b, qr(-0.35, 0.35) * W, y + 0.12, zf + 0.22, 0.95, 0.62, 0.42, '#d6d8d6', mt);
      }
    if (Q() < 0.7)
      cy.push({m: at(b, (Q() < 0.5 ? -1 : 1) * (W / 2 - 0.25), 3.9, zf + 0.08, 0.11, b.h - 4.2, 0.11), c: '#8d8f8c'});
    /* sign sticking out over the footpath */
    if (Q() < (blr ? 0.62 : 0.5)) {
      const s = Q() < 0.5 ? -1 : 1,
        h = Math.min(4.6, b.h - 5),
        id = (Q() * 8) | 0,
        y = 4.3 + h / 2,
        x = s * (W / 2 - 0.5);
      if (h > 2.2) {
        box(b, x, 4.3, zf + 1.0, 0.16, h, 1.24, '#16181c', mt);
        for (const f of [-1, 1])
          blades.push({m: at(b, x + f * 0.09, y, zf + 1.0, 1.15, h - 0.1, 1, (f * Math.PI) / 2), u: [id / 8, 0]});
        box(b, x, 4.7, zf + 0.25, 0.08, 0.08, 0.6, '#777', mt);
        box(b, x, 4.0 + h, zf + 0.25, 0.08, 0.08, 0.6, '#777', mt);
      }
    }
  }
  for (const b of [...front, ...back]) {
    const f = !!b.fl,
      top = b.h;
    /* parapet, stair room, water tanks, dish, pipes */
    for (const s of [-1, 1]) {
      box(b, 0, top, (s * b.d) / 2 - s * 0.1, b.w, 0.5, 0.2, b.c);
      box(b, (s * b.w) / 2 - s * 0.1, top, 0, 0.2, 0.5, b.d, b.c);
    }
    if (Q() < 0.7) box(b, qr(-0.2, 0.2) * b.w, top, -b.d * 0.2, 2.8, 2.5, 2.8, b.c);
    const nt = b.sty === 1 ? 0 : 1 + ((Q() * 3) | 0);
    for (let k = 0; k < nt; k++) {
      const x = qr(-0.36, 0.36) * b.w,
        z = qr(-0.1, 0.34) * b.d;
      box(b, x, top, z, 1.3, 1.1, 1.3, '#8a8780');
      cy.push({m: at(b, x, top + 1.1, z, 0.62, 1.35, 0.62), c: Q() < 0.8 ? '#101114' : '#2f6fe0'});
      cy.push({m: at(b, x, top + 2.45, z, 0.26, 0.14, 0.26), c: '#101114'});
    }
    if (Q() < 0.4) {
      cy.push({m: at(b, b.w * 0.3, top, b.d * 0.3, 0.05, 1.6, 0.05), c: '#999'});
      cy.push({m: at(b, b.w * 0.3, top + 1.5, b.d * 0.3, 0.55, 0.08, 0.55, 0.4, 1.0), c: '#dfe3e6'});
    }
    /* big film-poster style hoardings on roofs */
    if (Q() < (f ? 0.13 : 0.1) && b.w > 8.5) {
      const w = Math.min(b.w, 11),
        h = w * 0.5,
        z = b.d / 2 - 0.5,
        id = (Q() * 4) | 0;
      for (const x of [-0.4, 0, 0.4]) box(b, x * w, top, z - 0.35, 0.14, h + 1.4, 0.14, '#55595f', mt);
      box(b, 0, top + 1.2, z - 0.12, w + 0.3, h + 0.3, 0.16, '#24272c', mt);
      ads.push({m: at(b, 0, top + 1.35 + h / 2, z, w, h, 1), u: [(id % 2) / 2, ((id / 2) | 0) / 2]});
    }
  }

  /* ---------- the painted pictures: signs, posters, grills, washing, leaves ---------- */
  const words = blr
      ? [
          'ಕಾಫಿ|FILTER COFFEE',
          'ಬೇಕರಿ|IYENGAR STYLE BAKERY',
          'ಊಟ|FULL MEALS READY',
          'ಔಷಧಿ|MEDICALS 24 HRS',
          'DARSHINI|DOSA · IDLI · VADA',
          'MOBILE REPAIR|SCREEN IN 10 MIN',
          'XEROX|PRINT · SCAN',
          'JUICE CENTRE|FRESH ONLY',
          'PG FOR GENTS|WIFI · 3 MEALS',
          'SALOON|HAIR & BEARD',
          'TYRES|PUNCTURE SHOP',
          'SILK SAREES|WEDDING SPECIAL',
          'TUITION|MATHS · PHYSICS',
          'HARDWARE|PAINTS · PIPES',
          'CHAI ADDA|CUTTING ₹12',
          'GYM|FIRST DAY FREE'
        ]
      : mum
        ? [
            'चाय|CUTTING CHAI ₹15',
            'वडा पाव|HOT & SPICY',
            'बेकरी|PAV · KHARI',
            'दवा|CHEMIST 24 HRS',
            'JUICE CENTRE|SITAPHAL CREAM',
            'IRANI CAFE|BUN MASKA',
            'MOBILE REPAIR|SCREEN IN 10 MIN',
            'XEROX|PRINT · SCAN',
            'TAILOR|SUIT IN 2 DAYS',
            'KULFI|FALOODA',
            'LAUNDRY|SAME DAY',
            'OPTICIANS|FREE EYE TEST',
            'SEA LODGE|ROOMS',
            'PAAN SHOP|SWEET PAAN',
            'BOOKS|OLD & NEW',
            'GYM|FIRST DAY FREE'
          ]
        : [
            'కాఫీ|TIFFINS',
            'బేకరీ|CAKES · PUFFS',
            'మందులు|MEDICALS 24 HRS',
            'PUNUGULU|HOT ₹30',
            'BIRYANI|FAMILY PACK',
            'MURI MIXTURE|BEACH SPECIAL',
            'FISH FRY|TODAY CATCH',
            'JUICE CENTRE|FRESH ONLY',
            'MOBILE REPAIR|SCREEN IN 10 MIN',
            'XEROX|PRINT · SCAN',
            'SURF SHOP|BOARDS ON RENT',
            'ICE CREAM|SITAPHAL',
            'SILK SAREES|WEDDING SPECIAL',
            'TYRES|PUNCTURE SHOP',
            'ARAKU COFFEE|BEANS',
            'GYM|FIRST DAY FREE'
          ],
    pal = [
      ['#b3202c', '#ffe9a8'],
      ['#0f5a3c', '#ffffff'],
      ['#ffd21f', '#1a1a1a'],
      ['#1a4fa0', '#ffffff'],
      ['#111317', '#ff5fa2'],
      ['#f4f1e8', '#b3202c'],
      ['#111317', '#4fe0ff'],
      ['#e8611a', '#fff6da']
    ],
    font = (x, t, max, size, f) => {
      do x.font = f.replace('$', size--);
      while (x.measureText(t).width > max && size > 10);
    };
  const FN = "900 $px Inter,'Noto Sans','Noto Sans Kannada','Noto Sans Telugu','Noto Sans Devanagari',sans-serif";
  const signT = canvasTex(
    2048,
    1024,
    x => {
      for (let i = 0; i < 32; i++) {
        const X = (i % 4) * 512,
          Y = 896 - ((i / 4) | 0) * 128,
          [a, b] = words[i % 16].split('|'),
          [bg, fg] = pal[(i * 5 + ((i / 16) | 0) * 3) % 8];
        x.save();
        x.beginPath();
        x.rect(X, Y, 512, 128);
        x.clip();
        x.fillStyle = bg;
        x.fillRect(X, Y, 512, 128);
        x.strokeStyle = fg;
        x.globalAlpha = 0.55;
        x.lineWidth = 5;
        x.strokeRect(X + 8, Y + 8, 496, 112);
        x.globalAlpha = 1;
        x.fillStyle = fg;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        font(x, a, 440, 66, FN);
        x.fillText(a, X + 256, Y + 50);
        font(x, b, 420, 30, FN);
        x.fillText(b, X + 256, Y + 99);
        x.restore();
      }
    },
    false
  );
  const bladeT = canvasTex(
    1024,
    512,
    x => {
      const w = blr
        ? ['HOTEL', 'COFFEE', 'PG', 'ROOMS', 'DOSA', 'GYM', 'CAFE', 'LODGE']
        : mum
          ? ['HOTEL', 'CHAI', 'LODGE', 'ROOMS', 'CAFE', 'KULFI', 'BAR-B-Q', 'JUICE']
          : ['HOTEL', 'TIFFIN', 'ROOMS', 'BEACH', 'CAFE', 'LODGE', 'JUICE', 'FISH'];
      w.forEach((t, i) => {
        const X = i * 128,
          c = neon[i % 6];
        x.fillStyle = '#0c0d12';
        x.fillRect(X, 0, 128, 512);
        x.strokeStyle = c;
        x.lineWidth = 7;
        x.strokeRect(X + 9, 9, 110, 494);
        x.fillStyle = i % 2 ? '#fff4d6' : c;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        const s = Math.min(92, 440 / t.length);
        x.font = `900 ${s}px Inter,sans-serif`;
        [...t].forEach((q, k) => x.fillText(q, X + 64, 256 + (k - (t.length - 1) / 2) * s * 1.04));
      });
    },
    false
  );
  const adT = canvasTex(
    1024,
    512,
    x => {
      const a = blr
        ? [
            '1 BHK ₹45K|DEPOSIT 10 MONTHS',
            'STANDUP AT 9|TRAFFIC TILL 11',
            'FIRST KAAPI|THEN EVERYTHING',
            'DRIFT BHAI|DRIVE SAFE, DRIFT HERE'
          ]
        : mum
          ? [
              'SEA VIEW FLAT|₹8 CR ONLY',
              'VADA PAV|IS A PERSONALITY',
              '8:12 LOCAL|MISS MAT KARNA',
              'DRIFT BHAI|DRIVE SAFE, DRIFT HERE'
            ]
          : [
              'SUNSET SHOW|FREE ENTRY DAILY',
              'PUNUGULU|KEKA TASTE',
              'ONE MORE ROUND|BEACH ROAD',
              'DRIFT BHAI|DRIVE SAFE, DRIFT HERE'
            ];
      const g2 = [
        ['#ff3d7f', '#ffb020'],
        ['#1b2a6b', '#22c8ff'],
        ['#5b2a12', '#ffb066'],
        ['#0f7a3a', '#c6ff3d']
      ];
      a.forEach((t, i) => {
        const X = (i % 2) * 512,
          Y = 256 - ((i / 2) | 0) * 256,
          g = x.createLinearGradient(X, Y, X + 512, Y + 256),
          [p, q] = t.split('|');
        g.addColorStop(0, g2[i][0]);
        g.addColorStop(1, g2[i][1]);
        x.fillStyle = g;
        x.fillRect(X, Y, 512, 256);
        x.save();
        x.beginPath();
        x.rect(X, Y, 512, 256);
        x.clip();
        x.fillStyle = 'rgba(255,255,255,.14)';
        x.beginPath();
        x.arc(X + 420, Y + 40, 150, 0, 7);
        x.fill();
        x.restore();
        x.fillStyle = '#fff';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        font(x, p, 460, 88, FN);
        x.fillText(p, X + 256, Y + 108);
        font(x, q, 440, 36, FN);
        x.fillText(q, X + 256, Y + 190);
      });
    },
    false
  );
  const railT = canvasTex(256, 128, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      x.strokeStyle = '#fff';
      x.lineWidth = 9;
      x.strokeRect(0, 5, w, h - 10);
      x.lineWidth = 6;
      for (let i = 0; i < 8; i++) {
        x.beginPath();
        x.moveTo(i * 32 + 16, 0);
        x.lineTo(i * 32 + 16, h);
        x.stroke();
        x.beginPath();
        x.arc(i * 32, 64, 13, 0, 7);
        x.stroke();
      }
    }),
    clothT = canvasTex(
      512,
      128,
      (x, w, h) => {
        x.clearRect(0, 0, w, h);
        for (let s = 0; s < 2; s++) {
          x.fillStyle = '#ddd';
          x.fillRect(s * 256, 3, 256, 5);
          let X = s * 256 + 12;
          while (X < s * 256 + 215) {
            const a = qr(26, 52),
              b = qr(60, 116);
            x.fillStyle = qp(['#e53935', '#2f6fe0', '#ffd21f', '#f4f6f8', '#2eaa4a', '#ff7ab0', '#ff8a3d', '#5b3b8c']);
            x.fillRect(X, 6, Math.min(a, s * 256 + 248 - X), b);
            x.fillStyle = 'rgba(0,0,0,.16)';
            for (let k = 6; k < a; k += 9) x.fillRect(X + k, 6, 3, b);
            X += a + qr(4, 14);
          }
        }
      },
      false
    ),
    leafT = canvasTex(
      256,
      256,
      x => {
        x.clearRect(0, 0, 256, 256);
        for (let i = 0; i < 150; i++) {
          const a = Q() * 6.283,
            r = Math.sqrt(Q()) * 104,
            v = 150 + Q() * 105;
          x.save();
          x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
          x.rotate(Q() * 6.283);
          x.fillStyle = `rgb(${v},${v},${v})`;
          x.beginPath();
          x.ellipse(0, 0, 15, 6.5, 0, 0, 7);
          x.fill();
          x.restore();
        }
      },
      false
    );
  const atlas = (m, a, b) => {
    m.customProgramCacheKey = () => `atlas${a}-${b}`;
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aU;')
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>\nvMapUv=vMapUv*vec2(${a.toFixed(4)},${b.toFixed(4)})+aU;`
        );
    };
    return m;
  };
  const plane = new THREE.PlaneGeometry(1, 1),
    bright = (t, k) => new THREE.MeshBasicMaterial({map: t, color: new THREE.Color(k, k, k)});
  batch(plane, atlas(bright(signT, night ? 0.95 : 0.8), 1 / 4, 1 / 8), signs, {attrs: {aU: 'u'}});
  batch(plane, atlas(bright(bladeT, night ? 1.5 : 0.95), 1 / 8, 1), blades, {attrs: {aU: 'u'}});
  batch(plane, atlas(bright(adT, night ? 0.85 : 0.8), 1 / 2, 1 / 2), ads, {attrs: {aU: 'u'}});
  const railM = new THREE.MeshStandardMaterial({
    map: railT,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.45,
    metalness: 0.5
  });
  railM.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv.x*=max(1.,floor(length(instanceMatrix[0].xyz)/1.6+.5));'
    );
  };
  batch(plane, railM, rails, {shadow: true});
  batch(
    plane,
    atlas(
      new THREE.MeshStandardMaterial({map: clothT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9}),
      1 / 2,
      1
    ),
    cloth,
    {attrs: {aU: 'u'}}
  );

  /* ---------- street furniture ---------- */
  const scoot = [],
    trees = [[], [], []],
    trunks = [],
    folk = [],
    brolly = [],
    wires = [];
  const spot = (i, off) => {
    const t = T[((i % N) + N) % N];
    return {
      x: t.p.x + t.r.x * off,
      z: t.p.z + t.r.z * off,
      y: t.p.y + 0.22,
      yaw: Math.atan2(-t.r.x * Math.sign(off), -t.r.z * Math.sign(off)),
      i
    };
  };
  const okSpot = (o, m = HW + 1.2) => roadGap(o.x, o.z) > m && !wet(o.x, o.z, 6);
  /* trees between the lamps */
  for (let i = 20; i < N; i += Math.round(17 / SEG))
    for (const side of [-1, 1]) {
      if (Q() < 0.28 || crowdNear(i, 24) || chevNear(i, 5)) continue;
      const o = spot(i + ((qr(-3, 3) / SEG) | 0), side * (HW + 3.2));
      if (!okSpot(o, HW + 2.6) || flyNear(o.x, o.z, 11)) continue;
      const h = qr(4.4, 5.6),
        r = qr(1.9, 2.6);
      o.yaw = Q() * 6;
      trunks.push({m: at(o, 0, -0.1, 0, 0.17, h, 0.17, 0, qr(-0.05, 0.05), qr(-0.05, 0.05)), c: '#4a382c'});
      for (let k = 0; k < 3; k++)
        trunks.push({m: at(o, 0, h * 0.66, 0, 0.08, 2, 0.08, k * 2.1 + 0.4, 0.7), c: '#4a382c'});
      trees[blr ? (Q() < 0.45 ? 1 : 0) : Q() < 0.22 ? 2 : 0].push({m: at(o, 0, h + 0.7, 0, r, r * 0.78, r)});
    }
  /* light poles with a mess of wires */
  let lastP = [null, null];
  for (let i = 8; i < N; i += Math.round(26 / SEG))
    [-1, 1].forEach((side, q) => {
      const o = spot(i, side * (HW + 3.55));
      if (!okSpot(o, HW + 3) || flyNear(o.x, o.z, 14)) return (lastP[q] = null);
      cy.push({m: at(o, 0, -0.2, 0, 0.1, 8.2, 0.1), c: '#6f7276'});
      box(o, 0, 7.2, 0, 1.7, 0.1, 0.1, '#55585c', mt);
      box(o, 0, 6.5, 0, 0.9, 0.1, 0.1, '#55585c', mt);
      if (Q() < 0.3) {
        box(o, 0, 5.2, 0.3, 0.8, 0.95, 0.55, '#5d6a63', mt);
      }
      const P = lastP[q];
      if (P && Math.hypot(P.x - o.x, P.z - o.z) < 34)
        for (const [dx, y] of [
          [-0.75, 7.3],
          [0, 7.3],
          [0.75, 7.3],
          [-0.4, 6.6],
          [0.4, 6.55],
          [0.1, 6.2]
        ]) {
          const sag = qr(0.5, 1.5),
            a = pA.setFromMatrixPosition(at(P, dx, y, 0)).clone(),
            b = pA.setFromMatrixPosition(at(o, dx, y, 0)).clone();
          for (let k = 0; k < 10; k++)
            for (const u of [k / 10, (k + 1) / 10])
              wires.push(lerp(a.x, b.x, u), lerp(a.y, b.y, u) - sag * 4 * u * (1 - u), lerp(a.z, b.z, u));
        }
      lastP[q] = o;
    });
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  const wm = new THREE.LineSegments(
    wg,
    new THREE.LineBasicMaterial({color: '#0b0c10', transparent: true, opacity: 0.8})
  );
  wm.frustumCulled = false;
  sc.add(wm);
  /* scooters parked in rows */
  for (const b of front) {
    if (Q() < 0.5 || crowdNear(b.i, 22) || chevNear(b.i, 6)) continue;
    const n = 2 + ((Q() * 4) | 0);
    for (let k = 0; k < n; k++) {
      const o = spot(b.i + Math.round(((k - n / 2) * 0.95) / SEG), b.side * (HW + 3.45));
      if (!okSpot(o, HW + 2.8)) continue;
      scoot.push({
        m: at(o, ((k - n / 2) * 0.95) % SEG, 0, 0, 1, 1, 1, qr(-0.2, 0.2) + (Q() < 0.3 ? Math.PI : 0), 0, 0.09),
        c: qp(['#d9262e', '#2f6fe0', '#e9edf1', '#15181d', '#f2c21a', '#2e8a7a', '#8d9298'])
      });
    }
  }
  const part = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    g = g.index ? g.toNonIndexed() : g;
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const a = new Float32Array(g.attributes.position.count * 3),
      k = new THREE.Color(c);
    for (let i = 0; i < a.length; i += 3) k.toArray(a, i);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d),
    Y = (a, b, h, s = 10) => new THREE.CylinderGeometry(a, b, h, s);
  const scG = mergeGeometries([
    part(B(0.34, 0.42, 0.62), '#fff', 0, 0.6, -0.42),
    part(B(0.36, 0.1, 0.6), '#fff', 0, 0.34, 0.12),
    part(B(0.36, 0.62, 0.09), '#fff', 0, 0.66, 0.42, -0.22),
    part(B(0.26, 0.24, 0.2), '#fff', 0, 1.02, 0.5),
    part(B(0.3, 0.12, 0.74), '#111', 0, 0.86, -0.4),
    part(B(0.66, 0.05, 0.05), '#222', 0, 1.14, 0.42),
    part(B(0.16, 0.1, 0.03), '#fff7dd', 0, 1.02, 0.61),
    part(B(0.2, 0.08, 0.03), '#c01818', 0, 0.72, -0.74),
    part(Y(0.23, 0.23, 0.12, 14), '#0c0d0f', 0, 0.23, 0.62, 0, 0, Math.PI / 2),
    part(Y(0.23, 0.23, 0.12, 14), '#0c0d0f', 0, 0.23, -0.58, 0, 0, Math.PI / 2)
  ]);
  batch(
    scG,
    new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.3, metalness: 0.25, envMapIntensity: 1}),
    scoot,
    {shadow: true}
  );

  /* leafy trees: hundreds of cut-out cards, lit like a round bush and swaying */
  {
    const gs = [],
      n = new THREE.Vector3();
    for (let i = 0; i < 34; i++) {
      const u = (i + 0.5) / 34,
        a = i * 2.39996,
        y = 1 - 1.72 * u,
        r = Math.sqrt(Math.max(0, 1 - y * y));
      n.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const g = new THREE.PlaneGeometry(1.15, 1.15).toNonIndexed();
      g.rotateZ(Q() * 6)
        .rotateX(qr(-0.9, 0.9))
        .rotateY(Q() * 6);
      const k = i % 3 ? 0.72 : 0.4;
      g.translate(n.x * k, n.y * k, n.z * k);
      const p = g.attributes.position,
        c = new Float32Array(p.count * 3);
      for (let v = 0; v < p.count; v++) {
        n.fromBufferAttribute(p, v);
        const sh = 0.45 + 0.55 * clamp(n.y * 0.6 + n.length() * 0.55, 0, 1);
        c.set([sh, sh, sh], v * 3);
        n.y += 0.35;
        n.normalize();
        g.attributes.normal.setXYZ(v, n.x, n.y, n.z);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      gs.push(g);
    }
    const tg = mergeGeometries(gs);
    trees.forEach((l, k) => {
      const m = new THREE.MeshStandardMaterial({
        map: leafT,
        color: ['#4f8a3a', '#ff86bd', '#ff7a2e'][k],
        vertexColors: true,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        roughness: 0.75,
        envMapIntensity: 0.9
      });
      m.onBeforeCompile = s => {
        s.uniforms.fT = tU;
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float fT;')
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nfloat sw=fT*1.7+instanceMatrix[3].x*.3+position.y*2.;transformed.x+=sin(sw)*.05;transformed.z+=cos(sw*.8)*.05;'
          );
      };
      batch(tg, m, l, {shadow: true});
    });
  }

  /* people walking on the footpath, moved by the graphics chip. In Bangalore rain they carry umbrellas */
  for (const b of front)
    for (let k = 0; k < 2; k++) {
      if (Q() < 0.28 || crowdNear(b.i, 20) || chevNear(b.i, 4)) continue;
      const o = spot(b.i + ((qr(-4, 4) / SEG) | 0), b.side * (HW + qr(2.0, 2.9)));
      if (!okSpot(o, HW + 1.7)) continue;
      const w = [Q() * 40, qr(1.6, 4.2), qr(0.7, 1.3), Q()],
        e = {m: at(o, 0, 0, 0, 1, qr(0.92, 1.06), 1), c: qp(jackC), w};
      folk.push(e);
      if (blr && Q() < 0.75)
        brolly.push({
          m: e.m,
          w,
          c: qp(['#e53935', '#ffd21f', '#22c8ff', '#ff5fa2', '#15181d', '#35c07a', '#7b4bd6', '#ff8a1a'])
        });
    }
  const walk = (m, legs) => {
    m.customProgramCacheKey = () => 'walk' + legs;
    m.onBeforeCompile = s => {
      s.uniforms.fT = tU;
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\nuniform float fT;attribute vec4 aW;${legs ? 'attribute float aL;' : ''}`
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
float wp=fT*aW.z/aW.y+aW.x,wt=fract(wp*.25)*4.,ws=wt<2.?wt-1.:3.-wt,wd=wt<2.?1.:-1.;
objectNormal=vec3(objectNormal.z*wd,objectNormal.y,-objectNormal.x*wd);`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
float st=fT*aW.z*5.2+aW.x;
${legs ? 'if(abs(aL)>.5){float an=sin(st)*.55*sign(aL)*(abs(aL)>1.5?-.8:1.);float py=abs(aL)>1.5?1.36:.82;float yy=transformed.y-py;transformed.y=py+yy*cos(an);transformed.z+=yy*sin(an);}' : ''}
transformed.y+=abs(cos(st))*.035;
transformed=vec3(transformed.z*wd+ws*aW.y,transformed.y,-transformed.x*wd);`
        );
    };
    return m;
  };
  const limb = (g, v) => {
      g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1));
      return g;
    },
    fg = mergeGeometries([
      limb(part(new THREE.CapsuleGeometry(0.19, 0.42, 3, 8).scale(1, 1, 0.72), '#fff', 0, 1.12, 0), 0),
      limb(part(new THREE.SphereGeometry(0.135, 10, 8), '#a86b42', 0, 1.64, 0), 0),
      limb(part(new THREE.SphereGeometry(0.145, 10, 6, 0, 6.3, 0, 1.7), '#15110f', 0, 1.665, -0.015), 0),
      limb(part(Y(0.085, 0.06, 0.82, 7), '#262b38', -0.095, 0.41, 0), 1),
      limb(part(Y(0.085, 0.06, 0.82, 7), '#262b38', 0.095, 0.41, 0), -1),
      limb(part(Y(0.05, 0.04, 0.6, 6), '#fff', -0.25, 1.08, 0), 2),
      limb(part(Y(0.05, 0.04, 0.6, 6), '#fff', 0.25, 1.08, 0), -2)
    ]);
  batch(fg, walk(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.75}), true), folk, {
    attrs: {aW: 'w'}
  });
  const ug = mergeGeometries([
    part(new THREE.SphereGeometry(0.72, 10, 5, 0, 6.2832, 0, 1.05), '#fff', 0.12, 1.62, 0.08),
    part(Y(0.015, 0.015, 1.1, 5), '#bbb', 0.12, 1.8, 0.08)
  ]);
  batch(
    ug,
    walk(
      new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.35, side: THREE.DoubleSide, flatShading: false}),
      false
    ),
    brolly,
    {attrs: {aW: 'w'}}
  );

  batch(cube, new THREE.MeshStandardMaterial({roughness: blr ? 0.5 : 0.8}), bx, {});
  batch(cube, new THREE.MeshStandardMaterial({roughness: 0.4, metalness: 0.45}), mt, {});
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 9);
  cyl.translate(0, 0.5, 0);
  batch(cyl, new THREE.MeshStandardMaterial({roughness: 0.45}), cy, {});
  batch(
    new THREE.CylinderGeometry(0.75, 1, 1, 8).translate(0, 0.5, 0),
    new THREE.MeshStandardMaterial({roughness: 0.95}),
    trunks,
    {shadow: true}
  );
  if (glow.length) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      soft = canvasTex(
        64,
        64,
        x => {
          const r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
          r.addColorStop(0, 'rgba(255,255,255,.55)');
          r.addColorStop(0.5, 'rgba(255,255,255,.2)');
          r.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = r;
          x.fillRect(0, 0, 64, 64);
        },
        false
      );
    const im = batch(
      g,
      new THREE.MeshBasicMaterial({
        map: soft,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.6
      }),
      glow
    );
    im.renderOrder = 2;
    FX.noMirror.push(im);
  }

  /* old plain concrete (flyovers, walls) gets dirt and bumps too */
  sc.traverse(o => {
    const m = o.material;
    if (
      !m ||
      !m.isMeshStandardMaterial ||
      m.map ||
      m.emissiveMap ||
      m.vertexColors ||
      o.isInstancedMesh ||
      m.roughness < 0.88
    )
      return;
    if (m.userData.dirt) return;
    m.userData.dirt = 1;
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vDW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvDW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vDW;float dh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+1.),f.x),f.y),f.z);}`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
float dq=dn(vDW*vec3(1.6,.22,1.6)),dr=dn(vDW*7.);diffuseColor.rgb*=(.62+.38*dr)*(1.-.45*smoothstep(.5,.85,dq));`
        );
    };
    m.needsUpdate = true;
  });
  FX.city = {
    front: front.length,
    back: back.length,
    boxes: bx.length + mt.length,
    cyl: cy.length,
    folk: folk.length,
    trees: trees.map(t => t.length),
    scoot: scoot.length,
    signs: signs.length
  };
}
