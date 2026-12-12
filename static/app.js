(function () {
  'use strict';
  const TOKEN = document.querySelector('meta[name="deck-token"]').content;
  const $ = (id) => document.getElementById(id);

  let cfg = null;
  let bootId = null;
  let curPage = 0;
  let totalPages = 5;
  let procsPageIdx = 3;
  let procTimer = null;
  let toastTimer = null;
  let wakeLock = null;

  const GLYPHS = {
    volup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>',
    voldown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    playpause: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"/><rect x="17" y="5" width="3" height="14" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="4 5 14 12 4 19 4 5"/><rect x="16" y="5" width="3.5" height="14" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="20 5 10 12 20 19 20 5"/><rect x="4.5" y="5" width="3.5" height="14" rx="1"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    monitors: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="13" height="10" rx="2"/><path d="M15 8h5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-3"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><polyline points="7 9 11 12 7 15"/><line x1="13" y1="15" x2="17" y2="15"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="2"/><line x1="3" y1="14" x2="21" y2="14"/><line x1="8" y1="20" x2="16" y2="20"/></svg>',
    calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="10" y2="11"/><line x1="14" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="10" y2="15"/><line x1="14" y1="15" x2="16" y2="15"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15 9 22 9.5 16.5 14 18.2 21 12 17.3 5.8 21 7.5 14 2 9.5 9 9"/></svg>'
  };

  const WX_ICONS = { sun: '☀', 'cloud-sun': '⛅', cloud: '☁', rain: '🌧', storm: '⛈' };

  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {} }

  function toast(msg, err) {
    const el = $('toast');
    el.textContent = msg;
    el.className = 'show' + (err ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = ''; }, 2000);
  }

  async function api(path, body) {
    const r = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: { 'X-Deck-Token': TOKEN, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    });
    if (r.status === 401) { location.reload(); throw new Error('token'); }
    return r.json();
  }

  function fmtRate(bps) {
    if (!bps || bps < 1024) return Math.round(bps || 0) + ' B/s';
    if (bps < 1024 * 1024) return (bps / 1024).toFixed(0) + ' KB/s';
    return (bps / (1024 * 1024)).toFixed(1) + ' MB/s';
  }

  function fmtRam(mb) {
    if (mb >= 1024) return (mb / 1024).toFixed(2) + ' GB';
    return Math.round(mb) + ' MB';
  }

  function shortGpuName(raw) {
    if (!raw) return 'GPU';
    return String(raw)
      .replace(/NVIDIA GeForce /i, '')
      .replace(/AMD Radeon /i, '')
      .replace(/ Laptop GPU/i, '')
      .trim() || 'GPU';
  }

  // ---- Confirm modal ----
  let confirmCb = null;
  function askConfirm(title, desc, cb) {
    $('m-title').textContent = title;
    $('m-desc').textContent = desc;
    confirmCb = cb;
    $('modal').classList.remove('hidden');
  }
  $('m-cancel').addEventListener('click', () => { $('modal').classList.add('hidden'); confirmCb = null; });
  $('m-ok').addEventListener('click', () => {
    $('modal').classList.add('hidden');
    if (confirmCb) { const fn = confirmCb; confirmCb = null; fn(); }
  });

  // ---- Clock ----
  const DAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function tickClock() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    $('clk-hm').textContent = hh + ':' + mm;
    $('clk-s').textContent = ss;
    $('clk-date').textContent = DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  }
  tickClock();
  setInterval(tickClock, 1000);

  // ---- Navigation & Swipe ----
  function goPage(idx) {
    curPage = Math.max(0, Math.min(totalPages - 1, idx));
    const stepPct = 100 / totalPages;
    $('track').style.transform = 'translateX(-' + (curPage * stepPct) + '%)';
    document.querySelectorAll('#tabs .tab').forEach((b) => {
      const on = Number(b.dataset.page) === curPage;
      b.classList.toggle('on', on);
      if (on && b.scrollIntoView) b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
    if (curPage === procsPageIdx) {
      loadProcs();
      if (!procTimer) procTimer = setInterval(loadProcs, 3000);
    } else if (procTimer) {
      clearInterval(procTimer); procTimer = null;
    }
  }

  let sx = 0, sy = 0;
  $('viewport').addEventListener('touchstart', (e) => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  $('viewport').addEventListener('touchend', (e) => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      buzz(8);
      goPage(curPage + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  // ---- Render Config (Deck + Quick Actions) ----
  function renderConfig(c) {
    cfg = c;
    if (c.accent) document.documentElement.style.setProperty('--accent', c.accent);
    if (c.name) $('host-name').textContent = c.name;

    const qr = $('quick-row');
    qr.textContent = '';
    (c.quickActions || []).forEach((q) => {
      const btn = document.createElement('button');
      btn.className = 'qbtn';
      btn.innerHTML = '<span class="qdot" style="background:' + (q.color || '#0a84ff') + '"></span><span></span>';
      btn.querySelector('span:last-child').textContent = q.label;
      btn.addEventListener('click', () => {
        const fire = async () => {
          buzz(12);
          const r = await api('/api/quick', { id: q.id });
          toast(r.ok ? q.label : (r.error || 'Erro'), !r.ok);
        };
        if (q.confirm) askConfirm(q.label + '?', 'Confirmar esta ação no PC?', fire);
        else fire();
      });
      qr.appendChild(btn);
    });

    const trays = (c.trays && c.trays.length) ? c.trays : [{ id: 'tray_atalhos', name: 'Atalhos', buttons: c.buttons || [] }];
    const track = $('track');
    track.querySelectorAll('.page-deck-dyn').forEach((el) => el.remove());
    const gamesPage = $('page-games');

    trays.forEach((tr) => {
      const sec = document.createElement('section');
      sec.className = 'page page-deck page-deck-dyn';
      const grid = document.createElement('div');
      grid.className = 'deck-grid';

      const list = (tr.buttons || []).slice(0, 15);
      for (let i = 0; i < 15; i++) {
        const b = list[i];
        if (!b) {
          const empty = document.createElement('div');
          empty.className = 'tile empty-slot';
          grid.appendChild(empty);
          continue;
        }
        const tile = document.createElement('button');
        tile.className = 'tile' + (b.icon && b.icon.type === 'image' ? ' has-img' : '');
        tile.style.setProperty('--c', b.color || '#0a84ff');

        const ico = document.createElement('div');
        ico.className = 't-ico';
        if (b.icon && b.icon.type === 'image' && b.icon.value) {
          const img = document.createElement('img');
          img.src = b.icon.value;
          img.alt = b.label;
          ico.appendChild(img);
        } else {
          const g = (b.icon && b.icon.value) || 'star';
          ico.innerHTML = GLYPHS[g] || GLYPHS.star;
        }
        tile.appendChild(ico);

        const nm = document.createElement('div');
        nm.className = 't-name';
        nm.textContent = b.label || '';
        tile.appendChild(nm);

        if (b.hasLong) {
          const ld = document.createElement('span');
          ld.className = 'long-dot';
          tile.appendChild(ld);
        }

        let holdT = null, held = false;
        const trigger = async (isLong) => {
          const fire = async () => {
            buzz(isLong ? [18, 30, 18] : 14);
            try {
              const r = await api('/api/press', { id: b.id, long: isLong });
              tile.classList.add(r.ok ? 'ok' : 'err');
              setTimeout(() => tile.classList.remove('ok', 'err'), 450);
              if (!r.ok) toast(r.error || 'Falha ao executar', true);
              else if (isLong) toast(b.label + ' (toque longo)');
            } catch (_) {
              toast('Sem conexão com o PC', true);
            }
          };
          if (b.confirm) askConfirm(b.label + '?', 'Confirmar esta ação no PC?', fire);
          else fire();
        };

        tile.addEventListener('pointerdown', () => {
          held = false; tile.classList.add('down');
          if (b.hasLong) {
            holdT = setTimeout(() => { held = true; tile.classList.remove('down'); trigger(true); }, 550);
          }
        });
        const end = (fireShort) => {
          clearTimeout(holdT); tile.classList.remove('down');
          if (fireShort && !held) trigger(false);
        };
        tile.addEventListener('pointerup', () => end(true));
        tile.addEventListener('pointercancel', () => end(false));
        tile.addEventListener('pointerleave', () => end(false));
        grid.appendChild(tile);
      }

      sec.appendChild(grid);
      track.insertBefore(sec, gamesPage);
    });

    const allPages = track.querySelectorAll(':scope > .page');
    totalPages = allPages.length;
    procsPageIdx = 1 + trays.length + 2;
    track.style.width = (totalPages * 100) + '%';
    allPages.forEach((pg) => { pg.style.width = (100 / totalPages) + '%'; });

    const tabNames = ['Home'].concat(trays.map((t) => t.name || 'Atalhos')).concat(['Jogos', 'Em Jogo', 'Processos', 'Hardware']);
    const tabsEl = $('tabs');
    tabsEl.textContent = '';
    tabNames.forEach((name, idx) => {
      const tb = document.createElement('button');
      tb.className = 'tab' + (idx === curPage ? ' on' : '');
      tb.dataset.page = String(idx);
      tb.textContent = name;
      tb.addEventListener('click', () => { buzz(8); goPage(idx); });
      tabsEl.appendChild(tb);
    });
    goPage(Math.min(curPage, totalPages - 1));
  }

  // ---- Media controls & interactive scrubbing ----
  let mediaState = { active: false, status: 'stopped', pos: 0, dur: 0, at: 0, canSeek: false };
  let scrubbing = false;
  let scrubTarget = 0;

  function fmtMMSS(sec) {
    if (!sec || sec < 0 || !isFinite(sec)) return '0:00';
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + String(r).padStart(2, '0');
  }

  function paintSeek(pos, dur) {
    const p = Math.max(0, Math.min(dur || 0, pos || 0));
    const pct = dur > 0 ? Math.min(100, Math.max(0, (p / dur) * 100)) : 0;
    $('media-fill').style.width = pct.toFixed(2) + '%';
    $('media-thumb').style.left = pct.toFixed(2) + '%';
    $('m-pos').textContent = fmtMMSS(p);
    $('m-dur').textContent = fmtMMSS(dur);
  }

  setInterval(() => {
    if (scrubbing || !mediaState.active || mediaState.dur <= 0) return;
    let livePos = mediaState.pos;
    if (mediaState.status === 'playing' && mediaState.at) {
      livePos += (Date.now() - mediaState.at) / 1000;
    }
    paintSeek(livePos, mediaState.dur);
  }, 250);

  const mediaBar = $('media-bar');
  function calcSeekFromEvent(e) {
    const rect = mediaBar.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const frac = rect.width > 0 ? x / rect.width : 0;
    return frac * (mediaState.dur || 0);
  }
  mediaBar.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
  mediaBar.addEventListener('touchend', (e) => e.stopPropagation(), { passive: true });
  mediaBar.addEventListener('pointerdown', (e) => {
    if (!mediaState.active || mediaState.dur <= 0) return;
    e.stopPropagation();
    scrubbing = true;
    mediaBar.classList.add('dragging');
    try { mediaBar.setPointerCapture(e.pointerId); } catch (_) {}
    scrubTarget = calcSeekFromEvent(e);
    paintSeek(scrubTarget, mediaState.dur);
  });
  mediaBar.addEventListener('pointermove', (e) => {
    if (!scrubbing) return;
    e.stopPropagation();
    scrubTarget = calcSeekFromEvent(e);
    paintSeek(scrubTarget, mediaState.dur);
  });
  const finishScrub = async (e, commit) => {
    if (!scrubbing) return;
    e.stopPropagation();
    scrubbing = false;
    mediaBar.classList.remove('dragging');
    try { mediaBar.releasePointerCapture(e.pointerId); } catch (_) {}
    if (commit && mediaState.dur > 0) {
      buzz(10);
      mediaState.pos = scrubTarget;
      mediaState.at = Date.now();
      paintSeek(scrubTarget, mediaState.dur);
      const r = await api('/api/media/seek', { pos: scrubTarget });
      if (!r.ok) toast(r.error || 'Não foi possível ajustar o tempo', true);
    }
  };
  mediaBar.addEventListener('pointerup', (e) => finishScrub(e, true));
  mediaBar.addEventListener('pointercancel', (e) => finishScrub(e, false));

  document.querySelectorAll('.mbtn[data-media]').forEach((b) => {
    b.addEventListener('click', async () => {
      buzz(10);
      await api('/api/quick', { id: 'media:' + b.dataset.media });
    });
  });

  function renderMedia(m) {
    if (!m) return;
    mediaState = {
      active: !!m.active,
      status: m.status || 'stopped',
      pos: Number(m.pos || 0),
      dur: Number(m.dur || 0),
      at: Date.now(),
      canSeek: !!(m.canSeek || m.dur > 0)
    };
    $('media-app').textContent = m.active ? (m.app || 'TOCANDO AGORA') : 'MÍDIA DO PC';
    $('media-title').textContent = m.active ? m.title : 'Nada tocando';
    $('media-artist').textContent = m.active ? (m.artist || m.album || 'Reproduzindo no PC') : 'YouTube, YT Music ou Spotify';
    $('m-play').textContent = m.status === 'playing' ? '⏸' : '▶';
    mediaBar.classList.toggle('seekable', mediaState.active && mediaState.dur > 0);
    if (!scrubbing) paintSeek(mediaState.pos, mediaState.dur);

    const art = $('media-art');
    const bg = $('media-bg');
    if (m.cover) {
      art.style.backgroundImage = 'url("' + m.cover + '")';
      art.textContent = '';
      bg.style.backgroundImage = 'url("' + m.cover + '")';
      bg.classList.add('on');
    } else {
      art.style.backgroundImage = '';
      art.textContent = '♫';
      bg.classList.remove('on');
    }
  }

  // ---- Weather ----
  function renderWeather(w) {
    if (!w) return;
    $('wx-ico').textContent = WX_ICONS[w.icon] || '☁';
    $('wx-temp').textContent = w.temp != null ? Math.round(w.temp) + '°' : '--°';
    $('wx-desc').textContent = w.desc || '';
    const subParts = [w.name || 'São Paulo'];
    if (w.hi != null && w.lo != null) subParts.push('Max ' + w.hi + '° Min ' + w.lo + '°');
    $('wx-sub').textContent = subParts.join(' · ');

    const hl = $('wx-hourly');
    hl.textContent = '';
    (w.hourly || []).forEach((h) => {
      const d = document.createElement('div');
      d.className = 'wx-h';
      d.innerHTML = '<span>' + h.h + '</span><b>' + h.t + '°</b>';
      hl.appendChild(d);
    });
  }

  // ---- Sparkline helper ----
  function drawSpark(id, arr) {
    const svg = $(id);
    if (!svg || !arr || arr.length < 2) return;
    const poly = svg.querySelector('polyline');
    const pts = arr.map((v, i) => {
      const x = (i / (arr.length - 1)) * 120;
      const y = 24 - (Math.min(100, Math.max(0, v)) / 100) * 22;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    poly.setAttribute('points', pts);
  }

  // ---- Telemetry ----
  function renderTelemetry(t) {
    if (!t || !t.cpu) return;
    const cLoad = Math.round(t.cpu.load || 0);
    const cTemp = t.cpu.temp != null ? Math.round(t.cpu.temp) + '°C' : '—°C';
    $('h-cpu').textContent = cLoad + '%';
    $('h-cpu-sub').textContent = cTemp + (t.cpu.clock ? ' · ' + (t.cpu.clock / 1000).toFixed(1) + 'GHz' : '');
    $('h-cpu-bar').style.width = cLoad + '%';

    const g = t.gpu || {};
    const gpuLbl = shortGpuName(g.name);
    $('h-gpu-lbl').textContent = gpuLbl;
    $('gm-gpu-lbl').textContent = gpuLbl;
    $('d-gpu-lbl').textContent = gpuLbl;

    const gLoad = g.load != null ? Math.round(g.load) : 0;
    const gTemp = g.temp != null ? Math.round(g.temp) + '°C' : '—°C';
    const gPow = g.power != null ? Math.round(g.power) + 'W' : '—W';
    $('h-gpu').textContent = gLoad + '%';
    $('h-gpu-sub').textContent = gTemp + ' · ' + gPow;
    $('h-gpu-bar').style.width = gLoad + '%';

    const rPct = Math.round(t.ram.pct || 0);
    $('h-ram').textContent = rPct + '%';
    $('h-ram-sub').textContent = t.ram.usedGb + ' / ' + t.ram.totalGb + ' GB';
    $('h-ram-bar').style.width = rPct + '%';

    const fans = t.fans || {};
    const hasRpm = fans.cpuRpm != null || fans.gpuRpm != null;
    const hasGpuPct = fans.gpuPct != null;
    const downStr = fmtRate(t.net.down);
    const upStr = fmtRate(t.net.up);

    if (hasRpm) {
      const cf = fans.cpuRpm != null ? fans.cpuRpm : '—';
      const gf = fans.gpuRpm != null ? fans.gpuRpm : '—';
      $('h-fnet-lbl').textContent = 'VENTOINHAS';
      $('h-fnet-val').textContent = cf + ' / ' + gf + ' RPM';
      $('h-fnet-sub').textContent = '↓ ' + downStr + ' · ↑ ' + upStr;
      const maxRpm = Math.max(fans.cpuRpm || 0, fans.gpuRpm || 0);
      $('h-fnet-bar').style.width = Math.min(100, (maxRpm / 6000) * 100) + '%';
      $('fan-pill').classList.remove('hidden');
      $('tb-fans').textContent = cf + '/' + gf;
    } else if (hasGpuPct) {
      const pct = Math.round(fans.gpuPct);
      $('h-fnet-lbl').textContent = 'FAN GPU';
      $('h-fnet-val').textContent = pct + '%';
      $('h-fnet-sub').textContent = '↓ ' + downStr + ' · ↑ ' + upStr;
      $('h-fnet-bar').style.width = Math.min(100, pct) + '%';
      $('fan-pill').classList.remove('hidden');
      $('tb-fans').textContent = pct + '%';
    } else {
      $('h-fnet-lbl').textContent = 'REDE';
      $('h-fnet-val').textContent = '↓ ' + downStr;
      $('h-fnet-sub').textContent = '↑ ' + upStr;
      $('h-fnet-bar').style.width = Math.min(100, (t.net.down / (25 * 1024 * 1024)) * 100) + '%';
      $('fan-pill').classList.add('hidden');
    }

    // Detailed Hardware Page
    $('d-cpu-load').textContent = cLoad + '%';
    $('d-cpu-temp').textContent = cTemp;
    $('d-cpu-clk').textContent = t.cpu.clock ? t.cpu.clock + ' MHz' : '—';
    $('d-gpu-load').textContent = gLoad + '%';
    $('d-gpu-temp').textContent = gTemp;
    $('d-gpu-meta').textContent = gPow + (g.clock ? ' · ' + Math.round(g.clock) + ' MHz' : '');

    $('d-cfan').textContent = fans.cpuRpm != null ? fans.cpuRpm + ' RPM' : 'Ative o LHM';
    $('d-cfan-bar').style.width = fans.cpuRpm != null ? Math.min(100, (fans.cpuRpm / 6000) * 100) + '%' : '0%';
    if (fans.gpuRpm != null) {
      $('d-gfan').textContent = fans.gpuRpm + ' RPM';
      $('d-gfan-bar').style.width = Math.min(100, (fans.gpuRpm / 6000) * 100) + '%';
    } else if (hasGpuPct) {
      $('d-gfan').textContent = Math.round(fans.gpuPct) + '%';
      $('d-gfan-bar').style.width = Math.min(100, fans.gpuPct) + '%';
    } else {
      $('d-gfan').textContent = 'Ative o LHM';
      $('d-gfan-bar').style.width = '0%';
    }

    if (g.memTotal) {
      const vp = Math.round((g.memUsed / g.memTotal) * 100);
      $('d-vram-pct').textContent = vp + '%';
      $('d-vram').textContent = (g.memUsed / 1024).toFixed(1) + ' / ' + (g.memTotal / 1024).toFixed(1) + ' GB';
    }
    $('d-ram-pct').textContent = rPct + '%';
    $('d-ram').textContent = t.ram.usedGb + ' / ' + t.ram.totalGb + ' GB';
    if (t.disk) {
      $('d-disk-pct').textContent = Math.round(t.disk.pct) + '%';
      $('d-disk').textContent = t.disk.usedGb + ' / ' + t.disk.totalGb + ' GB';
    }
    $('d-down').textContent = '↓ ' + downStr;
    $('d-up').textContent = '↑ ' + upStr;

    if (t.history) {
      drawSpark('spark-cpu', t.history.cpu);
      drawSpark('spark-gpu', t.history.gpu);
      drawSpark('gm-spark-cpu', t.history.cpuTemp.some((x) => x > 0) ? t.history.cpuTemp : t.history.cpu);
      drawSpark('gm-spark-gpu', t.history.gpuTemp.some((x) => x > 0) ? t.history.gpuTemp : t.history.gpu);
    }

    // Gaming HUD (Em Jogo)
    const setThermalClass = (el, temp, warmAt, hotAt) => {
      el.classList.remove('warm', 'hot');
      if (temp != null) {
        if (temp >= hotAt) el.classList.add('hot');
        else if (temp >= warmAt) el.classList.add('warm');
      }
    };
    const pks = t.peaks || {};
    $('gm-cpu-temp').textContent = cTemp;
    setThermalClass($('gm-cpu-temp'), t.cpu.temp, 72, 85);
    $('gm-cpu-load').textContent = cLoad + '%';
    $('gm-cpu-clk').textContent = t.cpu.clock ? (t.cpu.clock / 1000).toFixed(2) + ' GHz' : '— GHz';
    $('gm-cpu-max').textContent = 'MÁX ' + (pks.cpuTemp != null ? Math.round(pks.cpuTemp) + '°C' : '—°C');

    $('gm-gpu-temp').textContent = gTemp;
    setThermalClass($('gm-gpu-temp'), g.temp, 70, 82);
    $('gm-gpu-load').textContent = gLoad + '%';
    $('gm-gpu-pw').textContent = gPow + (g.clock ? ' · ' + Math.round(g.clock) + ' MHz' : '');
    $('gm-gpu-max').textContent = 'MÁX ' + (pks.gpuTemp != null ? Math.round(pks.gpuTemp) + '°C' : '—°C');

    const cfRpm = fans.cpuRpm;
    const gfRpm = fans.gpuRpm;
    $('gm-cfan').textContent = cfRpm != null ? cfRpm + ' RPM' : '— RPM';
    $('gm-cfan-bar').style.width = cfRpm != null ? Math.min(100, (cfRpm / 6000) * 100) + '%' : '0%';
    if (gfRpm != null) {
      $('gm-gfan').textContent = gfRpm + ' RPM';
      $('gm-gfan-bar').style.width = Math.min(100, (gfRpm / 6000) * 100) + '%';
    } else if (hasGpuPct) {
      $('gm-gfan').textContent = Math.round(fans.gpuPct) + '%';
      $('gm-gfan-bar').style.width = Math.min(100, fans.gpuPct) + '%';
    } else {
      $('gm-gfan').textContent = '— RPM';
      $('gm-gfan-bar').style.width = '0%';
    }
    const maxCurRpm = Math.max(cfRpm || 0, gfRpm || 0);
    const fmEl = $('gm-fan-mode');
    fmEl.classList.remove('turbo', 'max');
    if (cfRpm == null && gfRpm == null && !hasGpuPct) { fmEl.textContent = 'OPCIONAL'; }
    else if (maxCurRpm >= 4600 || (hasGpuPct && fans.gpuPct >= 85)) { fmEl.textContent = 'MÁXIMO'; fmEl.classList.add('max'); }
    else if (maxCurRpm >= 3200 || (hasGpuPct && fans.gpuPct >= 60)) { fmEl.textContent = 'TURBO'; fmEl.classList.add('turbo'); }
    else if (maxCurRpm >= 2000 || (hasGpuPct && fans.gpuPct >= 35)) { fmEl.textContent = 'NORMAL'; }
    else { fmEl.textContent = 'SILENCIOSO'; }
    $('gm-fan-peak').textContent = (pks.cpuFan != null || pks.gpuFan != null)
      ? 'Pico: ' + (pks.cpuFan != null ? pks.cpuFan : '—') + ' / ' + (pks.gpuFan != null ? pks.gpuFan : '—') + ' RPM'
      : 'Ative o LibreHardwareMonitor p/ RPM';

    if (g.memTotal) {
      const vp = Math.round((g.memUsed / g.memTotal) * 100);
      $('gm-vram-pct').textContent = vp + '%';
      $('gm-vram').textContent = (g.memUsed / 1024).toFixed(1) + ' / ' + (g.memTotal / 1024).toFixed(1) + ' GB';
      $('gm-vram-bar').style.width = vp + '%';
      setThermalClass($('gm-vram'), vp, 80, 92);
    }
    $('gm-ram-pct').textContent = rPct + '%';
    $('gm-ram').textContent = t.ram.usedGb + ' / ' + t.ram.totalGb + ' GB';
    $('gm-ram-bar').style.width = rPct + '%';
    setThermalClass($('gm-ram'), rPct, 80, 92);

    const ping = t.net && t.net.ping;
    $('gm-ping').textContent = ping != null ? ping + ' ms' : '— ms';
    setThermalClass($('gm-ping'), ping, 55, 100);
    $('gm-ping-st').textContent = ping == null ? '—' : (ping < 45 ? 'ÓTIMO' : ping < 90 ? 'MÉDIO' : 'ALTO');
    $('gm-net').textContent = '↓ ' + downStr + ' · ↑ ' + upStr;
  }

  function renderAdb(a) {
    if (!a) return;
    $('usb-pill').textContent = a.status === 'connected' ? 'USB · ' + (a.model || 'Android') : 'USB';
    $('batt-pill').textContent = a.battery != null ? a.battery + '%' : '—%';
  }

  // ---- Games & Launchers Page ----
  function renderGames(g) {
    if (!g) return;
    const lb = $('launchers-bar');
    lb.textContent = '';
    (g.launchers || []).forEach((l) => {
      const btn = document.createElement('button');
      btn.className = 'lbtn';
      btn.style.setProperty('--lc', l.color || '#0a84ff');
      btn.innerHTML = '<span class="ltag"></span><span class="lname"></span>';
      btn.querySelector('.ltag').textContent = l.tag || 'APP';
      btn.querySelector('.lname').textContent = l.name;
      btn.addEventListener('click', async () => {
        buzz(14);
        const r = await api('/api/games/launch', { id: l.id });
        toast(r.ok ? 'Abrindo ' + l.name + '…' : (r.error || 'Erro ao abrir'), !r.ok);
      });
      lb.appendChild(btn);
    });

    const grid = $('games-grid');
    grid.textContent = '';
    const list = g.games || [];
    if (!list.length) {
      const em = document.createElement('div');
      em.className = 'gempty';
      em.textContent = 'Nenhum jogo detectado ainda. Instale pela Steam, Epic, Riot ou Xbox e ele aparecerá aqui automaticamente.';
      grid.appendChild(em);
      return;
    }
    list.forEach((item) => {
      const card = document.createElement('button');
      card.className = 'gcard';
      card.style.setProperty('--gc', item.color || '#ff7a1a');
      if (item.art && item.artType === 'cover') {
        const bg = document.createElement('img');
        bg.className = 'gbg'; bg.src = item.art; bg.alt = item.name;
        card.appendChild(bg);
      }
      const grad = document.createElement('div');
      grad.className = 'ggrad';
      card.appendChild(grad);

      if (item.art && item.artType === 'icon') {
        const iw = document.createElement('div');
        iw.className = 'gico-wrap';
        const im = document.createElement('img');
        im.src = item.art; im.alt = item.name;
        iw.appendChild(im);
        card.appendChild(iw);
      }

      const st = document.createElement('span');
      st.className = 'gstore';
      st.textContent = item.store || 'JOGO';
      card.appendChild(st);

      const ft = document.createElement('div');
      ft.className = 'gfoot';
      const nm = document.createElement('div');
      nm.className = 'gname'; nm.textContent = item.name;
      const pl = document.createElement('span');
      pl.className = 'gplay'; pl.textContent = '▶';
      ft.appendChild(nm); ft.appendChild(pl);
      card.appendChild(ft);

      card.addEventListener('click', async () => {
        buzz([14, 24, 14]);
        const r = await api('/api/games/launch', { id: item.id });
        toast(r.ok ? 'Iniciando ' + item.name + '…' : (r.error || 'Erro ao abrir'), !r.ok);
      });
      grid.appendChild(card);
    });
  }

  $('btn-rescan-games').addEventListener('click', async () => {
    buzz(10);
    const r = await api('/api/games/rescan', {});
    if (r.ok && r.games) {
      renderGames(r.games);
      toast((r.games.games.length) + ' jogos e ' + (r.games.launchers.length) + ' launchers encontrados');
    }
  });

  // ---- Processes Page ----
  async function loadProcs() {
    try {
      const r = await api('/api/processes');
      if (!r.ok) return;
      const list = $('procs-list');
      list.textContent = '';
      (r.items || []).forEach((p) => {
        const row = document.createElement('div');
        row.className = 'prow';
        const info = document.createElement('div');
        info.className = 'p-info';
        const nm = document.createElement('div');
        nm.className = 'p-name';
        nm.textContent = p.name;
        if (p.count > 1) {
          const sp = document.createElement('span');
          sp.textContent = '×' + p.count;
          nm.appendChild(sp);
        }
        const mt = document.createElement('div');
        mt.className = 'p-metrics';
        mt.innerHTML = '<b>' + fmtRam(p.ramMb) + '</b> · CPU ' + p.cpu.toFixed(1) + '%';
        info.appendChild(nm); info.appendChild(mt);
        row.appendChild(info);

        if (p.protected) {
          const tag = document.createElement('span');
          tag.className = 'sys-tag';
          tag.textContent = 'Sistema';
          row.appendChild(tag);
        } else {
          const kb = document.createElement('button');
          kb.className = 'kill-btn';
          kb.textContent = p.count > 1 ? 'Fechar ' + p.count : 'Fechar';
          kb.addEventListener('click', () => {
            askConfirm(
              'Encerrar ' + p.name + '?',
              'Vai fechar ' + p.count + ' processo(s) usando ' + fmtRam(p.ramMb) + ' de RAM.',
              async () => {
                buzz([20, 30, 20]);
                const kr = await api('/api/kill', { exe: p.exe });
                toast(kr.ok ? p.name + ' encerrado!' : (kr.error || 'Erro ao fechar'), !kr.ok);
                setTimeout(loadProcs, 500);
              }
            );
          });
          row.appendChild(kb);
        }
        list.appendChild(row);
      });
    } catch (_) {}
  }
  $('btn-refresh-procs').addEventListener('click', () => { buzz(8); loadProcs(); });
  $('btn-taskmgr').addEventListener('click', () => { buzz(10); api('/api/quick', { id: 'sys:taskmgr' }).catch(() => {}); });

  // ---- Gaming HUD Session Timer & Buttons ----
  let gmSec = 0, gmRun = false, gmInt = null;
  function paintGmTimer() {
    const h = Math.floor(gmSec / 3600);
    const m = Math.floor((gmSec % 3600) / 60);
    const s = gmSec % 60;
    $('gm-timer').textContent = (h > 0 ? String(h).padStart(2, '0') + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    $('btn-gm-timer').textContent = gmRun ? '⏸ Pausar' : (gmSec > 0 ? '▶ Cont.' : '▶ Tempo');
  }
  $('btn-gm-timer').addEventListener('click', () => {
    buzz(10);
    if (gmRun) { clearInterval(gmInt); gmRun = false; paintGmTimer(); return; }
    gmRun = true; paintGmTimer();
    gmInt = setInterval(() => { gmSec++; paintGmTimer(); }, 1000);
  });
  $('btn-gm-peaks').addEventListener('click', async () => {
    buzz(12);
    clearInterval(gmInt); gmRun = false; gmSec = 0; paintGmTimer();
    await api('/api/telemetry/reset-peaks', {});
    toast('Picos e cronômetro zerados!');
  });
  $('btn-gm-taskmgr').addEventListener('click', async () => {
    buzz(12);
    const r = await api('/api/quick', { id: 'sys:taskmgr' });
    toast(r.ok ? 'Abrindo Gerenciador de Tarefas…' : 'Erro ao abrir', !r.ok);
  });
  paintGmTimer();

  // ---- Focus Timer (Pomodoro) ----
  let fTotal = 25 * 60, fLeft = 25 * 60, fRun = false, fInt = null;
  function paintFocus() {
    const m = String(Math.floor(fLeft / 60)).padStart(2, '0');
    const s = String(fLeft % 60).padStart(2, '0');
    $('f-time').textContent = m + ':' + s;
    const frac = fTotal > 0 ? (1 - fLeft / fTotal) : 0;
    $('f-arc').setAttribute('stroke-dashoffset', (314.16 * frac).toFixed(2));
    $('f-toggle').textContent = fRun ? 'Pausar' : 'Iniciar';
  }
  document.querySelectorAll('.fpre').forEach((b) => {
    b.addEventListener('click', () => {
      buzz(8);
      clearInterval(fInt); fRun = false;
      document.querySelectorAll('.fpre').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      fTotal = Number(b.dataset.min) * 60; fLeft = fTotal;
      paintFocus();
    });
  });
  $('f-toggle').addEventListener('click', () => {
    buzz(12);
    if (fRun) { clearInterval(fInt); fRun = false; paintFocus(); return; }
    if (fLeft <= 0) fLeft = fTotal;
    fRun = true; paintFocus();
    fInt = setInterval(() => {
      fLeft--;
      if (fLeft <= 0) {
        fLeft = 0; clearInterval(fInt); fRun = false;
        buzz([120, 80, 120, 80, 200]);
        toast('Tempo de foco concluído!');
      }
      paintFocus();
    }, 1000);
  });
  $('f-reset').addEventListener('click', () => { buzz(8); clearInterval(fInt); fRun = false; fLeft = fTotal; paintFocus(); });
  paintFocus();

  // ---- Night Mode & Fullscreen ----
  $('btn-night').addEventListener('click', () => { buzz(8); document.body.classList.toggle('night'); });
  async function enterFs() {
    try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (_) {}
    try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (_) {}
    try { if (navigator.wakeLock && document.visibilityState === 'visible') wakeLock = await navigator.wakeLock.request('screen'); } catch (_) {}
  }
  $('btn-fs').addEventListener('click', () => {
    buzz(8);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else enterFs();
  });
  $('splash').addEventListener('pointerup', () => {
    try { sessionStorage.setItem('deck-started', '1'); } catch (_) {}
    $('splash').classList.add('gone');
    enterFs();
  });
  try {
    if (sessionStorage.getItem('deck-started') === '1') {
      $('splash').classList.add('gone');
    }
  } catch (_) {}
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && navigator.wakeLock) {
      navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {});
    }
  });

  // ---- Boot & SSE ----
  async function loadAll() {
    const s = await api('/api/state');
    if (bootId && s.config.bootId !== bootId) { location.reload(); return; }
    bootId = s.config.bootId;
    renderConfig(s.config);
    renderTelemetry(s.telemetry);
    renderMedia(s.media);
    renderWeather(s.weather);
    renderAdb(s.adb);
    renderGames(s.games);
  }

  let pingWatch = null;
  function watchBootSwitch() {
    if (pingWatch) return;
    pingWatch = setInterval(async () => {
      try {
        const r = await fetch('/ping', { cache: 'no-store' });
        if (!r.ok) return;
        const j = await r.json();
        if (j && j.bootId && bootId && j.bootId !== bootId) {
          clearInterval(pingWatch); pingWatch = null;
          location.reload();
        }
      } catch (_) {}
    }, 1500);
  }

  function connectSSE() {
    const es = new EventSource('/api/events?t=' + encodeURIComponent(TOKEN));
    es.onopen = () => {
      $('conn-dot').classList.add('ok');
      if (pingWatch) { clearInterval(pingWatch); pingWatch = null; }
      loadAll().catch(() => {});
    };
    es.onerror = () => {
      $('conn-dot').classList.remove('ok');
      watchBootSwitch();
    };
    es.addEventListener('telemetry', (e) => { try { renderTelemetry(JSON.parse(e.data)); } catch (_) {} });
    es.addEventListener('media', (e) => { try { renderMedia(JSON.parse(e.data)); } catch (_) {} });
    es.addEventListener('weather', (e) => { try { renderWeather(JSON.parse(e.data)); } catch (_) {} });
    es.addEventListener('adb', (e) => { try { renderAdb(JSON.parse(e.data)); } catch (_) {} });
    es.addEventListener('games', (e) => { try { renderGames(JSON.parse(e.data)); } catch (_) {} });
    es.addEventListener('config', (e) => { try { renderConfig(JSON.parse(e.data)); } catch (_) {} });
  }

  loadAll().then(connectSSE).catch(() => { setTimeout(() => location.reload(), 2000); });
})();
