// Showroom: a row of project cards seen through a liquid-glass lens (plain WebGL, no libraries).
// The cards are painted on a 2D canvas, then a fragment shader bends them through a
// tilted glass ellipse with chromatic edges. Scroll, drag, arrow keys and the buttons move it.
// Without JS or WebGL the plain list of cards in the HTML stays visible.
(() => {
  const wrap = document.querySelector("[data-lgw]");
  if (!wrap) return;
  const stage = wrap.querySelector("[data-lgc-stage]");
  const list = wrap.querySelector("[data-lgc-list]");
  const ctrl = wrap.querySelector("[data-lgc-ctrl]");
  const titleEl = wrap.querySelector("[data-lgc-title]");
  const countEl = wrap.querySelector("[data-lgc-count]");
  const viewEl = wrap.querySelector("[data-lgc-view]");
  const cursor = wrap.querySelector("[data-lgc-cursor]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Start only when the visitor scrolls near the showroom, so it costs nothing at page load.
  const io0 = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting) return;
    io0.disconnect();
    boot();
  }, { rootMargin: "900px 0px" });
  io0.observe(wrap);

  function boot() {

  const TX = {
    en: { view: "View project", gh: "Open on GitHub ↗", more: "More on GitHub" },
    ru: { view: "Открыть проект", gh: "Открыть GitHub ↗", more: "Ещё на GitHub" },
    kk: { view: "Жобаны ашу", gh: "GitHub-ты ашу ↗", more: "GitHub-та тағы" },
  }[document.documentElement.lang] || { view: "View project", gh: "Open on GitHub ↗", more: "More on GitHub" };
  const ITEMS = [
    { name: "TaskBoard API", href: "#p1", kind: "term", bg: ["#2a2d33", "#0b0c0e"] },
    { name: "Sushi Art", href: "#p2", kind: "photo", img: "/assets/sushi-live.jpg", bg: ["#ffffff", "#e9e7e2"] },
    { name: "BookVerse", href: "#p4", kind: "photo", img: "/assets/bookverse-live.jpg", bg: ["#ffffff", "#e9e7e2"] },
    { name: "Shoplet", href: "#p3", kind: "flow", bg: ["#ffffff", "#f1efea"] },
    { name: TX.more, href: "https://github.com/aqnietqaysarbay-ctrl", ext: true, kind: "more", bg: ["#F02E22", "#9e130b"] },
  ];
  const N = ITEMS.length, AS = 3 / 4, GAP = 14;

  // ---------- WebGL setup ----------
  const cv = document.createElement("canvas");
  const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  if (!gl) return; // keep the HTML list
  stage.appendChild(cv);
  list.hidden = true;
  ctrl.hidden = false;
  wrap.classList.add("is-live");

  const VS = "attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  // Lens shader adapted from the owner's template (dispersion, nova glow, ring, rim line), recoloured to chrome.
  const FS = `precision highp float;varying vec2 vUv;uniform sampler2D uTex;uniform vec2 uCenter;
uniform float uAspect,uFx,uTime,uShim;
const float SX=.565,SY=1.,ROT=1.1345,DISP=11.,GLOW=4.2,WG=.24,NOVA=12.,RING=6.,RR=.49,RW=.014,SF=12.,SS=3.5,SD=.12,RIMS=.578,RIMT=.6,RL=1.4,RLP=.488,RLW=.003;
const vec3 RINGC=vec3(.80,.86,.95);
vec3 lens(vec2 c,out float a){vec2 p=vUv-c;p.x*=uAspect;float ca=cos(ROT),sa=sin(ROT);p=mat2(ca,-sa,sa,ca)*p;
float d=length(p/vec2(SX,SY));a=0.;if(d>1.)return vec3(0.);float nd=clamp(d,0.,1.);
vec2 off=vUv-c;vec2 rd=normalize(off+1e-6);vec2 td=vec2(-rd.y,rd.x);float ang=atan(p.y,p.x);
float rs=smoothstep(RIMS,1.,nd);float fw=sin(ang*2.)*.55+sin(ang)*.25;float rsc=(SX+SY)*.5;
vec2 bUV=c+off+td*fw*rs*rsc*RIMT*uFx;float rm=smoothstep(.55,1.,nd);vec2 dd=off*DISP*.004*rm*uFx;
vec3 col=vec3(0.);vec3 cw=vec3(0.);
for(int i=0;i<12;i++){float t=float(i)/11.;vec3 s=texture2D(uTex,bUV+dd*(t-.5)).rgb;
vec3 w=vec3(exp(-pow(t/.38,2.)),exp(-pow((t-.5)/.38,2.)),exp(-pow((t-1.)/.38,2.)));col+=s*w;cw+=w;}
col/=max(cw,vec3(.001));col*=mix(.91,1.,smoothstep(0.,.38,nd));
float r2=nd*nd*.25;float gs=max(NOVA*GLOW*.003,.004);float nova=(exp(-r2/gs)+exp(-r2/(gs*7.))*.18)*WG*(GLOW/17.)*1.15;col+=vec3(nova)*uFx;
float dc=nd*.5;float ring=exp(-pow((dc-RR)/RW,2.))*RING*(GLOW/17.)*1.8;ring*=mix(1.,sin(ang*SF+uTime*SS)*SD+(1.-SD),uShim);
float aura=exp(-pow((dc-RR)/(RW*6.),2.))*.28*RING*(GLOW/17.);col+=RINGC*(ring+aura)*uFx;
col+=vec3(exp(-pow((dc-RLP)/RLW,2.))*RL)*uFx;a=smoothstep(1.,.93,d);return col;}
void main(){vec3 o=texture2D(uTex,vUv).rgb;float a;vec3 c=lens(uCenter,a);gl_FragColor=vec4(mix(o,c,a*uFx),1.);}`;

  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pg = gl.createProgram();
  gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pg);
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { cv.remove(); list.hidden = false; ctrl.hidden = true; wrap.classList.remove("is-live"); return; }
  gl.useProgram(pg);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pg, "p");
  gl.enableVertexAttribArray(ap);
  gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const U = (n) => gl.getUniformLocation(pg, n);
  const uCenter = U("uCenter"), uAspect = U("uAspect"), uFx = U("uFx"), uTime = U("uTime"), uShim = U("uShim");
  gl.uniform1f(uShim, reduce ? 0 : 1);

  // ---------- card artwork (2D) ----------
  const scene = document.createElement("canvas");
  const sx = scene.getContext("2d");
  const CW = 600, CH = 800;
  const cards = ITEMS.map(() => { const c = document.createElement("canvas"); c.width = CW; c.height = CH; return c; });

  const chromeFill = (g, y0, y1) => {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    [[0, "#ffffff"], [.34, "#d7dbe0"], [.48, "#5d636c"], [.54, "#f3f5f7"], [.78, "#9aa1aa"], [1, "#ffffff"]].forEach(([o, c]) => gr.addColorStop(o, c));
    return gr;
  };
  // the chrome star photo (same file as the stars on the page)
  const starImg = new Image();
  const star = (g, x, y, r) => {
    if (!starImg.complete || !starImg.naturalWidth) return;
    g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 24; g.shadowOffsetY = 12;
    g.drawImage(starImg, x - r, y - r, r * 2, r * 2); g.restore();
  };

  function paintCard(i, imgs) {
    const it = ITEMS[i], g = cards[i].getContext("2d"), img = imgs[i];
    const bg = g.createLinearGradient(0, 0, CW, CH);
    bg.addColorStop(0, it.bg[0]); bg.addColorStop(1, it.bg[1]);
    g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
    // brushed-metal lines
    g.globalAlpha = .06; g.fillStyle = "#fff";
    for (let y = 0; y < CH; y += 3) g.fillRect(0, y, CW, 1);
    g.globalAlpha = 1;
    const dark = it.kind === "term" || it.kind === "more";
    if (it.kind === "term") {
      g.font = "500 26px ui-monospace, Menlo, monospace";
      ["POST /auth/register", "POST /auth/login", "POST /boards", "GET  /boards", "GET  /boards/:id", "POST /boards/:id/members", "POST /boards/:id/tasks"]
        .forEach((l, k) => { g.fillStyle = k < 2 ? "#ffffff" : "#aab1ba"; g.fillText(l, 44, 120 + k * 46); });
      g.fillStyle = "#7d848e"; g.fillText("// 5 of 7 behind JWT", 44, 120 + 7 * 46 + 10);
    } else if (it.kind === "photo" && img) {
      g.save(); g.filter = "grayscale(1) contrast(1.25)";
      const s = Math.max(CW / img.width, 520 / img.height);
      g.drawImage(img, (CW - img.width * s) / 2 + 60, 40, img.width * s, img.height * s);
      g.restore();
      const fade = g.createLinearGradient(0, 380, 0, 600); fade.addColorStop(0, "rgba(255,255,255,0)"); fade.addColorStop(1, "#F02E22");
      g.fillStyle = fade; g.fillRect(0, 380, CW, 420);
    } else if (it.kind === "flow") {
      g.font = "80px 'Bestie Seventy', cursive"; g.fillStyle = "#16181b";
      ["catalogue", "bag", "login", "order"].forEach((w, k) => g.fillText(w, 60 + (k % 2) * 90, 150 + k * 105));
    } else if (it.kind === "more") {
      star(g, 420, 230, 150);
      star(g, 230, 360, 56);
      g.font = "34px Milker, 'Arial Black', sans-serif"; g.fillStyle = "#cfd4da";
      g.fillText("VUE · FLUTTER", 44, 120);
    }
    // big chrome number
    g.font = "250px 'Dusty Grunge', Anton, Impact, sans-serif";
    g.lineWidth = 6; g.strokeStyle = dark ? "#000" : "#3b3f45";
    const num = String(i + 1).padStart(2, "0");
    g.strokeText(num, 36, 760);
    g.fillStyle = chromeFill(g, 560, 770); g.fillText(num, 36, 760);
    g.font = "26px Milker, 'Arial Black', sans-serif"; g.fillStyle = dark ? "#e8ebef" : "#111";
    g.fillText(it.name.toUpperCase(), 44, 70);
  }
  const imgs = [];
  const paintAll = () => ITEMS.forEach((_, i) => paintCard(i, imgs));
  paintAll();
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  ITEMS.forEach((it, i) => {
    if (!it.img) return;
    const im = new Image();
    im.onload = () => { imgs[i] = im; fontsReady.then(paintAll); };
    im.src = it.img;
  });
  starImg.onload = () => fontsReady.then(paintAll);
  starImg.src = "/assets/star-chrome.webp";
  fontsReady.then(paintAll);

  // ---------- layout + motion ----------
  let W = 1, H = 1, dpr = 1, PH = 300;
  const sw = () => AS * PH + GAP, T = () => N * sw();
  function resize() {
    W = Math.max(1, stage.clientWidth); H = Math.max(1, stage.clientHeight);
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    PH = Math.max(160, Math.min(470, Math.round(H * .56), Math.round(W * .6 / AS)));
    cv.width = scene.width = Math.round(W * dpr); cv.height = scene.height = Math.round(H * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
  }
  resize();
  new ResizeObserver(resize).observe(stage);

  let scroll = 0, target = 0, vel = 0, energy = 0, prev = 0, fx = reduce ? 1 : 0, cur = -1;
  let drag = false, dId = null, dX = 0, dDist = 0, dVel = 0, lastIn = 0, snapped = true;
  const idxAt = (v) => Math.round(v / sw());
  const wrapI = (k) => ((k % N) + N) % N;
  let rects = [];

  function drawScene() {
    const g = sx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
    // faint grid like a studio backdrop
    g.strokeStyle = "rgba(11,11,11,.05)"; g.lineWidth = 1;
    for (let x = (W / 2) % 60; x < W; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    const s = 1 - .22 * energy, h = PH * s, w = AS * PH * s, tw = T();
    rects = [];
    for (let rep = -3; rep <= 3; rep++) {
      for (let i = 0; i < N; i++) {
        const x = i * sw() - scroll + rep * tw + W / 2;
        if (x + w < -20 || x - w > W + 20) continue;
        const y = H / 2;
        g.save();
        g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = 30; g.shadowOffsetY = 18;
        g.drawImage(cards[i], x - w / 2, y - h / 2, w, h);
        g.restore();
        rects.push({ l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2, i, x });
      }
    }
  }

  function setCurrent(i) {
    if (i === cur) return;
    cur = i;
    const it = ITEMS[i];
    titleEl.textContent = it.name;
    countEl.textContent = String(i + 1).padStart(2, "0") + "/" + String(N).padStart(2, "0");
    viewEl.href = it.href;
    viewEl.textContent = it.ext ? TX.gh : TX.view;
    if (it.ext) { viewEl.target = "_blank"; viewEl.rel = "noopener"; } else { viewEl.removeAttribute("target"); viewEl.removeAttribute("rel"); }
  }
  setCurrent(0);

  const open = (i) => {
    const it = ITEMS[i];
    if (it.ext) window.open(it.href, "_blank", "noopener");
    else document.querySelector(it.href)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };
  const step = (d) => { target = (idxAt(target) + d) * sw(); snapped = true; vel = 0; wake(); };
  wrap.querySelector("[data-lgc-prev]").addEventListener("click", () => step(-1));
  wrap.querySelector("[data-lgc-next]").addEventListener("click", () => step(1));
  wrap.addEventListener("keydown", (e) => {
    if (e.target.closest("a,button") && e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });

  // pointer: drag with inertia, click to focus / open
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const hit = (p) => rects.find((r) => p.x >= r.l && p.x <= r.r && p.y >= r.t && p.y <= r.b);
  cv.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    drag = true; dId = e.pointerId; dX = pos(e).x; dDist = 0; dVel = 0; vel = 0; snapped = false;
    try { cv.setPointerCapture(dId); } catch (_) {}
    cv.style.cursor = "grabbing"; wake();
  });
  cv.addEventListener("pointermove", (e) => {
    const p = pos(e);
    if (drag && e.pointerId === dId) {
      const dx = p.x - dX; dX = p.x; dDist += Math.abs(dx);
      const k = e.pointerType === "mouse" ? 1.4 : 1;
      target -= dx * k; dVel = dVel * .6 - dx * k * .4; lastIn = performance.now(); wake();
    }
    if (e.pointerType === "mouse") {
      const h = !drag && hit(p);
      cursor.style.transform = `translate(${e.clientX - wrap.querySelector(".lgc").getBoundingClientRect().left}px, ${e.clientY - wrap.querySelector(".lgc").getBoundingClientRect().top}px) scale(${h ? 1 : 0})`;
      cv.style.cursor = drag ? "grabbing" : h ? "pointer" : "grab";
    }
  });
  const up = (e) => {
    if (!drag || e.pointerId !== dId) return;
    drag = false; vel = dVel; dVel = 0; lastIn = performance.now(); snapped = false;
    try { cv.releasePointerCapture(dId); } catch (_) {}
    if (dDist < 6) {
      const h = hit(pos(e));
      if (h) {
        if (Math.abs(h.x - W / 2) < sw() / 2) open(h.i);
        else { target = idxAt(scroll + (h.x - W / 2)) * sw(); snapped = true; vel = 0; }
      }
    }
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  cv.addEventListener("pointerleave", () => { cursor.style.transform += " scale(0)"; });
  cv.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); target += e.deltaX * 1.3; lastIn = performance.now(); snapped = false; wake();
  }, { passive: false });

  // vertical page scroll moves the row while the section is pinned
  const pin = wrap;
  addEventListener("scroll", () => {
    if (drag) return;
    const r = pin.getBoundingClientRect();
    if (r.top > 0 || r.bottom < innerHeight) return;
    const p = Math.min(1, Math.max(0, -r.top / (pin.offsetHeight - innerHeight)));
    target = p * (N - 1) * sw(); snapped = false; lastIn = performance.now(); wake();
  }, { passive: true });

  let raf = 0, visible = false, t0 = performance.now();
  function tick(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    if (!drag) {
      target += vel; vel *= .86; if (Math.abs(vel) < .05) vel = 0;
      if (!snapped && now - lastIn > 140) { target = idxAt(target) * sw(); snapped = true; }
    }
    scroll += (target - scroll) * (reduce ? .3 : .1);
    const rs = scroll - prev; prev = scroll;
    const m = Math.min(1, Math.abs(rs) / 60);
    energy += (m - energy) * (m > energy ? .25 : .06);
    fx += ((1) - fx) * .04;
    setCurrent(wrapI(idxAt(scroll)));
    drawScene();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, scene);
    gl.uniform2f(uCenter, .5, .5);
    gl.uniform1f(uAspect, W / H);
    gl.uniform1f(uFx, fx);
    gl.uniform1f(uTime, (now - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    const moving = Math.abs(target - scroll) > .3 || vel !== 0 || energy > .01 || fx < .995 || drag;
    if (moving || !reduce) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; wake(); }, { rootMargin: "100px" }).observe(stage);
  document.addEventListener("visibilitychange", wake);
  }
})();
