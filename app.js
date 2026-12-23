(() => {
  const CFG = window.BQS_CONFIG || {};
  const links = CFG.links || {};
  const ca = String(CFG.ca || "0xcomingsoon");
  const isLive = /^0x[a-fA-F0-9]{40}$/.test(ca);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- language ---------- */
  let lang = "en";
  try { lang = localStorage.getItem("bqs_lang") || "en"; } catch (e) {}
  function applyLang(l) {
    lang = l === "zh" ? "zh" : "en";
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    $$("[data-en]").forEach((el) => { el.textContent = el.getAttribute("data-" + lang); });
    const t = $("#langToggle");
    if (t) { $(".l-en", t).classList.toggle("on", lang === "en"); $(".l-zh", t).classList.toggle("on", lang === "zh"); }
    refreshNote();
    refreshIntents();
    try { localStorage.setItem("bqs_lang", lang); } catch (e) {}
  }
  $("#langToggle")?.addEventListener("click", () => applyLang(lang === "en" ? "zh" : "en"));

  /* ---------- links (BSC only) ---------- */
  const suffix = isLive ? ca : "";
  $$(".buy-link").forEach((a) => { a.href = (links.buy || "https://pancakeswap.finance/swap?chain=bsc&outputCurrency=") + suffix; });
  $$(".scan-link").forEach((a) => {
    if (isLive) a.href = (links.bscscan || "https://bscscan.com/token/") + ca;
    else { a.href = "https://bscscan.com/"; }
  });
  $$(".dex-link").forEach((a) => {
    const d = links.dexscreener || "https://dexscreener.com/bsc/";
    // a full pair URL in config is used as-is; a bare prefix gets the CA appended
    a.href = /\/bsc\/0x[a-fA-F0-9]{40}$/.test(d) ? d : (isLive ? d + ca : "https://dexscreener.com/bsc");
  });
  $$(".ca-val, .ca-inline").forEach((el) => { el.textContent = ca; });
  function wireSocial(id, url) {
    const a = document.getElementById(id);
    if (!a) return;
    if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; a.removeAttribute("aria-disabled"); a.classList.add("social-live"); const lbl = a.querySelector("[data-en]"); if (lbl && /coming soon/i.test(lbl.getAttribute("data-en") || "")) { const t = id === "socX" ? "X" : "Telegram"; lbl.setAttribute("data-en", t); lbl.setAttribute("data-zh", t); lbl.textContent = t; } }
    else { a.addEventListener("click", (e) => e.preventDefault()); }
  }
  wireSocial("socX", links.x);
  wireSocial("socTg", links.telegram);

  /* ---------- copy ---------- */
  const toast = $("#toast");
  let toastTimer;
  function showToast(msg) { if (!toast) return; toast.textContent = msg; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 1800); }
  async function copyCa() {
    try { await navigator.clipboard.writeText(ca); }
    catch (e) { const ta = document.createElement("textarea"); ta.value = ca; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (_) {} ta.remove(); }
    showToast(lang === "zh" ? "合约地址已复制" : "Contract address copied");
  }
  $("#copyCa")?.addEventListener("click", copyCa);
  $("#copyCaMobile")?.addEventListener("click", copyCa);

  /* ---------- quantum state switch ---------- */
  const STATES = {
    sepia:   { eq: "|ψ⟩ = 1|Meme⟩ + 0|Gold⟩", ket: "|0⟩" },
    super:   { eq: "|ψ⟩ = α|Meme⟩ + β|Gold⟩", ket: "|Ψ⟩" },
    quantum: { eq: "|ψ⟩ = 0|Meme⟩ + 1|Gold⟩", ket: "|1⟩" }
  };
  let state = "super";
  function setState(s) {
    if (!STATES[s]) return;
    state = s;
    document.body.dataset.state = s;
    $$(".state-btn").forEach((b) => b.classList.toggle("on", b.dataset.s === s));
    const out = $("#eqOut");
    if (out) { out.style.opacity = 0; setTimeout(() => { out.textContent = STATES[s].eq; out.style.opacity = 1; }, 180); }
    const kb = $("#ketBadge"); if (kb) kb.textContent = STATES[s].ket;
  }
  $$(".state-btn").forEach((b) => b.addEventListener("click", () => setState(b.dataset.s)));

  /* ---------- canvas: golden interference rings ---------- */
  const canvas = $("#waveCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const mouse = { x: 0.72, y: 0.45, tx: 0.72, ty: 0.45 };
  let W = 0, H = 0, dpr = 1;
  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  const hero = $(".hero");
  hero?.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = (e.clientY - r.top) / r.height;
  });
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function waveColor() {
    return getComputedStyle(document.body).getPropertyValue("--wave-a").trim() || "243,186,47";
  }
  function draw(t) {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    const col = waveColor();
    const portrait = $(".hero-portrait");
    let cx = W * 0.72, cy = H * 0.45;
    if (portrait) { const pr = portrait.getBoundingClientRect(), hr = hero.getBoundingClientRect(); cx = pr.left - hr.left + pr.width / 2; cy = pr.top - hr.top + pr.height / 2; }
    // second source follows mouse subtly -> interference pattern
    const sx = mouse.x * W, sy = mouse.y * H;
    const sep = state === "sepia" ? 0.55 : state === "quantum" ? 1.25 : 0.9;
    const time = reduce ? 0 : t * 0.0006;
    const rings = 16;
    ctx.lineWidth = 1;
    for (let i = 1; i <= rings; i++) {
      const base = i * (Math.min(W, H) / 13);
      ctx.beginPath();
      const steps = 140;
      for (let k = 0; k <= steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        const px0 = cx + Math.cos(a) * base, py0 = cy + Math.sin(a) * base;
        const d = Math.hypot(px0 - sx, py0 - sy);
        const wobble = Math.sin(d * 0.035 - time * 4 + i * 0.4) * 7 * sep + Math.sin(a * 3 + time * 2) * 3;
        const r = base + wobble + Math.sin(time * 3 + i) * 2;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const alpha = Math.max(0, 0.26 - i * 0.014) * (state === "sepia" ? 0.7 : 1);
      ctx.strokeStyle = "rgba(" + col + "," + alpha.toFixed(3) + ")";
      ctx.stroke();
    }
    // faint auspicious-cloud arcs drifting on the left
    for (let j = 0; j < 5; j++) {
      const y = H * (0.15 + j * 0.18) + Math.sin(time * 1.5 + j) * 8;
      const x = W * 0.02 + ((time * 30 + j * 140) % (W * 0.5));
      ctx.beginPath();
      ctx.arc(x, y, 26, Math.PI * 0.9, Math.PI * 2.1);
      ctx.arc(x + 34, y - 8, 20, Math.PI * 1.1, Math.PI * 2.05);
      ctx.strokeStyle = "rgba(" + col + ",0.07)";
      ctx.stroke();
    }
    if (!reduce) requestAnimationFrame(draw);
  }
  if (canvas) { resize(); requestAnimationFrame(draw); }

  /* moon-gate tilt */
  const gate = $("#moonGate");
  const portraitWrap = $(".hero-portrait");
  if (gate && portraitWrap && !reduce) {
    portraitWrap.addEventListener("pointermove", (e) => {
      const r = portraitWrap.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      gate.style.transform = "perspective(900px) rotateY(" + (dx * 10).toFixed(2) + "deg) rotateX(" + (-dy * 10).toFixed(2) + "deg)";
    });
    portraitWrap.addEventListener("pointerleave", () => { gate.style.transform = ""; });
  }

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  $$(".reveal").forEach((el, i) => { el.style.transitionDelay = (i % 3) * 90 + "ms"; io.observe(el); });

  /* ---------- lightbox ---------- */
  const lb = $("#lightbox"), lbImg = $("#lbImg");
  const lbVid = $("#lbVid");
  function closeLb() { if (!lb) return; lb.hidden = true; lbImg.src = ""; if (lbVid) { lbVid.pause(); lbVid.removeAttribute("src"); lbVid.load(); lbVid.hidden = true; } lbImg.hidden = false; document.body.style.overflow = ""; }
  function openLb(src, alt) { if (!lb) return; if (lbVid) lbVid.hidden = true; lbImg.hidden = false; lbImg.src = src; lbImg.alt = alt || ""; lb.hidden = false; document.body.style.overflow = "hidden"; }
  $$(".mq-item").forEach((c) => c.addEventListener("click", () => openLb(c.dataset.full, $("img", c)?.alt)));
  function openVid(src) {
    if (!lb || !lbVid) return;
    lbImg.hidden = true; lbVid.hidden = false; lbVid.src = src; lbVid.muted = true;
    lb.hidden = false; document.body.style.overflow = "hidden";
    const pr = lbVid.play(); if (pr && pr.catch) pr.catch(() => {});
  }
  $$(".stage").forEach((st) => st.addEventListener("click", () => openVid(st.dataset.video)));

  /* ---------- hero ornaments: scroll parallax + gentle pointer drift ---------- */
  const hp = $(".hero-portrait");
  if (hp && !reduce) {
    let ticking = false;
    const upd = () => {
      const y = window.scrollY || 0;
      hp.style.setProperty("--py", Math.min(y * 0.08, 60).toFixed(1) + "px");
      ticking = false;
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* ---------- keep videos playing (mobile autoplay safety) ---------- */
  $$("video[autoplay]").forEach((v) => {
    v.muted = true;
    const tryPlay = () => { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); };
    if (v.paused) tryPlay();
    document.addEventListener("visibilitychange", () => { if (!document.hidden && v.paused && v.id !== "lbVid") tryPlay(); });
  });
  document.addEventListener("touchstart", () => { $$("video[autoplay]").forEach((v) => { if (v.paused && v.id !== "lbVid") { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } }); }, { passive: true, once: true });

  /* ---------- nav active section ---------- */
  const navLinks = $$(".nav-links a");
  const secs = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (secs.length && "IntersectionObserver" in window) {
    const nio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
      });
    }, { rootMargin: "-35% 0px -55% 0px" });
    secs.forEach((s) => nio.observe(s));
  }
  $("#lbClose")?.addEventListener("click", closeLb);
  lb?.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLb(); });

  
  /* ---------- X post kit ---------- */
  function refreshIntents() {
    $$(".tweet-intent").forEach((a) => {
      const target = document.getElementById(a.dataset.target);
      if (!target) return;
      a.href = "https://x.com/intent/tweet?text=" + encodeURIComponent(target.textContent.trim());
    });
  }
  $$(".copy-tweet").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const text = target.textContent.trim();
      try { await navigator.clipboard.writeText(text); }
      catch (e) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (_) {} ta.remove(); }
      showToast(lang === "zh" ? "推文文案已复制" : "X post text copied");
    });
  });

  /* ---------- DexScreener stats (only with a real CA) ---------- */
  let statsLive = false;
  function refreshNote() {
    const n = $("#stNote"); if (!n) return;
    if (statsLive) n.textContent = lang === "zh" ? "数据来自 DexScreener" : "Data from DexScreener";
    else n.textContent = lang === "zh" ? "上线后显示实时数据" : "Live stats appear after launch";
  }
  function fmtUsd(v) {
    const n = Number(v); if (!isFinite(n)) return "--";
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    return "$" + n.toFixed(n < 1 ? 6 : 2);
  }
  async function loadStats() {
    if (!isLive) return;
    try {
      const res = await fetch("https://api.dexscreener.com/latest/dex/tokens/" + ca);
      const data = await res.json();
      const pairs = (data.pairs || []).filter((p) => p.chainId === "bsc");
      if (!pairs.length) return;
      pairs.sort((a, b) => ((b.liquidity && b.liquidity.usd) || 0) - ((a.liquidity && a.liquidity.usd) || 0));
      const p = pairs[0];
      $("#stPrice").textContent = p.priceUsd ? "$" + Number(p.priceUsd).toPrecision(4) : "--";
      $("#stMcap").textContent = fmtUsd(p.marketCap || p.fdv);
      $("#stVol").textContent = fmtUsd(p.volume && p.volume.h24);
      $("#stLiq").textContent = fmtUsd(p.liquidity && p.liquidity.usd);
      statsLive = true; refreshNote();
    } catch (e) { /* keep -- */ }
  }

  applyLang(lang);
  setState("super");
  loadStats();
  if (isLive) setInterval(loadStats, 60000);
})();
