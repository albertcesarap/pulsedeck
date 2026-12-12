(function () {
  'use strict';
  const TOKEN = document.querySelector('meta[name="deck-token"]').content;
  const $ = (id) => document.getElementById(id);

  const GLYPHS = {
    volup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>',
    voldown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
    playpause: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"/><rect x="17" y="5" width="3" height="14" rx="1"/></svg>',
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

  const COLORS = ['#FF7A1A', '#0A84FF', '#30D158', '#5E5CE6', '#FF375F', '#FF453A', '#FF9F0A', '#64D2FF', '#9B6DFF', '#3A3A3C'];
  const MEDIA_OPTS = [['volup', 'Aumentar Volume (+)'], ['voldown', 'Diminuir Volume (−)'], ['mute', 'Silenciar / Mudo'], ['playpause', 'Play / Pause'], ['next', 'Próxima Faixa'], ['prev', 'Faixa Anterior']];
  const SYS_OPTS = [['lock', 'Bloquear PC'], ['taskmgr', 'Gerenciador de Tarefas'], ['volmixer', 'Mixer de Volume'], ['calc', 'Calculadora'], ['explorer', 'Explorador de Arquivos'], ['settings', 'Configurações do Windows']];

  const ACTION_TIPS = {
    app: 'Clique em "Escolher Programa" acima para selecionar qualquer .exe ou atalho — o ícone é extraído automaticamente!',
    url: 'Digite qualquer endereço da web (ex: https://www.youtube.com/ ou https://web.whatsapp.com/).',
    hotkey: 'Combine teclas com "+" (ex: ctrl+c, ctrl+v, win+shift+s, alt+f4, win+d).',
    media: 'Controla o volume ou player ativo do Windows (YouTube, Spotify, etc.).',
    system: 'Executa atalhos nativos e seguros do Windows sem precisar digitar comandos.',
    command: 'Para usuários avançados: executa um comando no Prompt do Windows (ex: DisplaySwitch.exe /extend).',
    none: 'Este botão não executará nenhuma ação ao tocar.'
  };

  const SEC_META = {
    shortcuts: ['Bandejas de Atalhos (Grade 5×3)', 'Clique em um botão para editar ou arraste um sobre o outro para trocar de posição.'],
    quick: ['Ações Rápidas da Home', 'Personalize os 4 botões de acesso rápido na parte inferior da tela Home do celular.'],
    games: ['Jogos & Launchers', 'Detectados automaticamente no seu PC — escolha quais exibir no celular.'],
    settings: ['Aparência & Sistema', 'Nome do deck, cor tema, cidade do clima e comportamento da conexão USB.'],
    guide: ['Guia de Uso & Diagnóstico', 'Passo a passo visual para conectar seu Android e aproveitar todos os recursos.']
  };

  const ONB_STEPS = [
    {
      title: 'Bem-vindo ao PulseDeck!',
      desc: 'Transforme qualquer celular Android em um painel de controle e monitor de hardware para o seu PC Windows — via cabo USB, ultra leve e 100% privado.',
      note: 'Sem instalar aplicativos no celular e sem abrir portas no Wi-Fi. Tudo roda direto no Chrome do Android pelo cabo USB.',
      visual: '<div class="onb-pill-box"><div class="big">💻</div><div class="lbl">Seu PC</div></div><div class="onb-arrow">⇄ USB ⇄</div><div class="onb-pill-box"><div class="big">📱</div><div class="lbl">Celular Android</div></div>'
    },
    {
      title: 'Passo 1: Conecte seu Android via USB',
      desc: 'No celular, ative a Depuração USB (Configurações → Sobre o telefone → toque 7× em Número da versão → Opções do desenvolvedor → Depuração USB) e plugue o cabo no PC.',
      note: 'Quando aparecer "Permitir depuração USB?" na tela do celular, marque "Sempre permitir" e toque em Permitir. O painel abre sozinho!',
      visual: '<div class="onb-pill-box"><div class="big">⚙️</div><div class="lbl">Depuração USB</div></div><div class="onb-arrow">→</div><div class="onb-pill-box"><div class="big">🔌</div><div class="lbl">Cabo USB</div></div><div class="onb-arrow">→</div><div class="onb-pill-box"><div class="big">✅</div><div class="lbl">Permitir</div></div>'
    },
    {
      title: 'Passo 2: Edite tudo em 1 clique',
      desc: 'Na aba Bandejas (5×3), clique em qualquer botão para mudar nome, cor, ícone ou escolher um programa do PC. Arraste botões para trocar de posição e crie quantas bandejas quiser!',
      note: 'Dica: clique sempre em "Salvar e Aplicar no Celular" (botão laranja no topo) para atualizar o celular instantaneamente.',
      visual: '<div class="onb-pill-box"><div class="big">⊞</div><div class="lbl">Grade 5×3</div></div><div class="onb-arrow">→</div><div class="onb-pill-box"><div class="big">📂</div><div class="lbl">Escolha Apps</div></div><div class="onb-arrow">→</div><div class="onb-pill-box"><div class="big">⚡</div><div class="lbl">Ao Vivo</div></div>'
    },
    {
      title: 'Passo 3: Jogos e Painel "Em Jogo"',
      desc: 'Seus jogos (Steam, Epic, Riot, Xbox) aparecem automaticamente na aba Jogos. E na aba Em Jogo você monitora CPU, GPU, VRAM, RAM, Ping e Ventoinhas em tempo real.',
      note: 'Opcional: para ver Temp. da CPU e RPM das Ventoinhas, instale o LibreHardwareMonitor gratuito e ative Options → Remote Web Server → Run. Veja os detalhes a qualquer momento na aba "📖 Guia de Uso".',
      visual: '<div class="onb-pill-box"><div class="big">🎮</div><div class="lbl">Auto Jogos</div></div><div class="onb-arrow">+</div><div class="onb-pill-box"><div class="big">🔥</div><div class="lbl">Em Jogo HUD</div></div><div class="onb-arrow">+</div><div class="onb-pill-box"><div class="big">🎵</div><div class="lbl">Mídia PC</div></div>'
    }
  ];

  let cfg = null;
  let trayIdx = 0;
  let slots = [];
  let selIdx = 0;
  let gamesData = null;
  let dirty = false;
  let toastT = null;
  let onbIdx = 0;

  function padTray(tr) {
    if (!Array.isArray(tr.buttons)) tr.buttons = [];
    tr.buttons = tr.buttons.slice(0, 15);
    while (tr.buttons.length < 15) tr.buttons.push(null);
  }

  function selectTray(idx) {
    trayIdx = Math.max(0, Math.min(cfg.trays.length - 1, idx));
    padTray(cfg.trays[trayIdx]);
    slots = cfg.trays[trayIdx].buttons;
    selIdx = 0;
    renderTrayBar();
    renderGrid();
    renderInspector();
  }

  function renderTrayBar() {
    const tp = $('tray-pills');
    tp.textContent = '';
    cfg.trays.forEach((tr, i) => {
      const b = document.createElement('button');
      b.className = 'tpill' + (i === trayIdx ? ' on' : '');
      b.textContent = tr.name || ('Bandeja ' + (i + 1));
      b.addEventListener('click', () => selectTray(i));
      tp.appendChild(b);
    });
    const cur = cfg.trays[trayIdx];
    $('tray-name-in').value = cur.name || '';
    $('pf-tray-title').textContent = (cur.name || 'ATALHOS').toUpperCase();
    $('btn-tray-del').disabled = cfg.trays.length <= 1;
    $('btn-tray-left').disabled = trayIdx === 0;
    $('btn-tray-right').disabled = trayIdx >= cfg.trays.length - 1;
  }

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 2500);
  }

  function markDirty(v) {
    dirty = v;
    $('dirty-tag').classList.toggle('hidden', !v);
  }

  async function api(path, body) {
    const r = await fetch(path, {
      method: body !== undefined ? 'POST' : 'GET',
      headers: { 'X-Deck-Token': TOKEN, 'Content-Type': 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    });
    return r.json();
  }

  function actionVal(a) {
    if (!a) return '';
    return a.path || a.url || a.command || a.key || a.keys || a.cmd || '';
  }

  function makeAction(type, val) {
    if (type === 'app') return { type: 'app', path: val, args: '' };
    if (type === 'url') return { type: 'url', url: val };
    if (type === 'command') return { type: 'command', command: val };
    if (type === 'media') return { type: 'media', key: val || 'playpause' };
    if (type === 'hotkey') return { type: 'hotkey', keys: val };
    if (type === 'system') return { type: 'system', cmd: val || 'lock' };
    return { type: 'none' };
  }

  function ensureSlot(i) {
    if (!slots[i]) {
      slots[i] = {
        id: 'b_' + Math.random().toString(36).slice(2, 9),
        label: 'Novo Atalho',
        color: '#FF7A1A',
        icon: { type: 'glyph', value: 'star' },
        action: { type: 'url', url: 'https://' },
        action2: { type: 'none' },
        confirm: false
      };
    }
    return slots[i];
  }

  // ---- Navigation ----
  function switchSection(secName) {
    document.querySelectorAll('.nav-btn').forEach((x) => x.classList.toggle('on', x.dataset.sec === secName));
    document.querySelectorAll('.sec').forEach((x) => x.classList.toggle('on', x.id === 'sec-' + secName));
    if (SEC_META[secName]) {
      $('hdr-title').textContent = SEC_META[secName][0];
      $('hdr-sub').textContent = SEC_META[secName][1];
    }
  }
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.addEventListener('click', () => switchSection(b.dataset.sec));
  });

  // ---- First-Run Visual Onboarding Tour ----
  function renderOnb() {
    const st = ONB_STEPS[onbIdx];
    $('onb-step-lbl').textContent = 'PASSO ' + (onbIdx + 1) + ' DE ' + ONB_STEPS.length;
    $('onb-title').textContent = st.title;
    $('onb-desc').textContent = st.desc;
    $('onb-note').textContent = st.note;
    $('onb-visual').innerHTML = st.visual;
    $('onb-prev').disabled = onbIdx === 0;
    $('onb-next').textContent = onbIdx === ONB_STEPS.length - 1 ? 'Começar a usar! ✓' : 'Próximo →';
    const dots = $('onb-dots');
    dots.textContent = '';
    ONB_STEPS.forEach((_, idx) => {
      const d = document.createElement('span');
      d.className = 'onb-dot' + (idx === onbIdx ? ' on' : '');
      dots.appendChild(d);
    });
  }
  function openOnb() {
    onbIdx = 0;
    renderOnb();
    $('onb-modal').classList.remove('hidden');
  }
  function closeOnb() {
    $('onb-modal').classList.add('hidden');
    try { localStorage.setItem('pulsedeck_onboarded_v1', '1'); } catch (_) {}
  }
  $('onb-prev').addEventListener('click', () => { if (onbIdx > 0) { onbIdx--; renderOnb(); } });
  $('onb-next').addEventListener('click', () => {
    if (onbIdx < ONB_STEPS.length - 1) { onbIdx++; renderOnb(); }
    else closeOnb();
  });
  $('onb-skip').addEventListener('click', closeOnb);
  $('btn-open-tour').addEventListener('click', openOnb);
  $('btn-guide-tour').addEventListener('click', openOnb);

  // Guide quick links
  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.goto;
      if (target === 'open-phone') $('btn-open-phone').click();
      else switchSection(target);
    });
  });
  $('btn-guide-phone').addEventListener('click', () => $('btn-open-phone').click());

  // ---- 1-Click Inspector Presets ----
  document.querySelectorAll('.pre-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pre = btn.dataset.pre;
      const b = ensureSlot(selIdx);
      if (pre === 'app') {
        $('btn-pick-app').click();
        return;
      }
      if (pre === 'url') {
        b.label = 'Site Favorito';
        b.color = '#0A84FF';
        b.icon = { type: 'glyph', value: 'globe' };
        b.action = { type: 'url', url: 'https://www.google.com/' };
      } else if (pre === 'hotkey') {
        b.label = 'Captura Tela';
        b.color = '#64D2FF';
        b.icon = { type: 'glyph', value: 'camera' };
        b.action = { type: 'hotkey', keys: 'win+shift+s' };
      } else if (pre === 'media') {
        b.label = 'Play / Pause';
        b.color = '#30D158';
        b.icon = { type: 'glyph', value: 'playpause' };
        b.action = { type: 'media', key: 'playpause' };
      } else if (pre === 'system') {
        b.label = 'Bloquear PC';
        b.color = '#FF453A';
        b.icon = { type: 'glyph', value: 'lock' };
        b.action = { type: 'system', cmd: 'lock' };
        b.confirm = true;
      }
      markDirty(true);
      renderGrid();
      renderInspector();
      toast('Modelo aplicado! Ajuste se quiser e clique em Salvar.');
    });
  });

  // ---- Render 5x3 Preview Grid ----
  let dragFrom = -1;
  function renderGrid() {
    const g = $('pf-grid');
    g.textContent = '';
    for (let i = 0; i < 15; i++) {
      const b = slots[i];
      const cell = document.createElement('button');
      cell.className = 'pf-slot' + (i === selIdx ? ' sel' : '') + (!b ? ' empty' : '') + (b && b.icon && b.icon.type === 'image' ? ' has-img' : '');
      cell.draggable = true;
      if (b) {
        cell.style.setProperty('--c', b.color || '#0A84FF');
        const ic = document.createElement('div');
        ic.className = 'p-ico';
        if (b.icon && b.icon.type === 'image' && b.icon.value) {
          const im = document.createElement('img'); im.src = b.icon.value; ic.appendChild(im);
        } else {
          ic.innerHTML = GLYPHS[(b.icon && b.icon.value) || 'star'] || GLYPHS.star;
        }
        cell.appendChild(ic);
        const lb = document.createElement('div');
        lb.className = 'p-lbl'; lb.textContent = b.label || '(sem nome)';
        cell.appendChild(lb);
        if (b.action2 && b.action2.type && b.action2.type !== 'none') {
          const d = document.createElement('span'); d.className = 'ldot'; cell.appendChild(d);
        }
      } else {
        cell.innerHTML = '<div style="font-size:20px;line-height:1">+</div><div class="p-lbl">Vazio</div>';
      }

      cell.addEventListener('click', () => {
        selIdx = i;
        ensureSlot(i);
        renderGrid();
        renderInspector();
      });
      cell.addEventListener('dragstart', () => { dragFrom = i; });
      cell.addEventListener('dragover', (e) => { e.preventDefault(); cell.classList.add('dragover'); });
      cell.addEventListener('dragleave', () => cell.classList.remove('dragover'));
      cell.addEventListener('drop', (e) => {
        e.preventDefault(); cell.classList.remove('dragover');
        if (dragFrom >= 0 && dragFrom !== i) {
          const tmp = slots[dragFrom]; slots[dragFrom] = slots[i]; slots[i] = tmp;
          selIdx = i;
          markDirty(true);
          renderGrid();
          renderInspector();
        }
        dragFrom = -1;
      });
      g.appendChild(cell);
    }
  }

  // ---- Dynamic Action Value Field ----
  function syncActionInput(type, val, inpEl, selEl, lblEl, prefix) {
    if (type === 'media' || type === 'system') {
      inpEl.classList.add('hidden');
      selEl.classList.remove('hidden');
      selEl.textContent = '';
      const opts = type === 'media' ? MEDIA_OPTS : SYS_OPTS;
      opts.forEach(([k, t]) => {
        const o = document.createElement('option'); o.value = k; o.textContent = t;
        selEl.appendChild(o);
      });
      selEl.value = opts.some(([k]) => k === val) ? val : opts[0][0];
      lblEl.textContent = prefix + (type === 'media' ? 'Comando de mídia' : 'Ação do Windows');
    } else if (type === 'none') {
      inpEl.classList.add('hidden');
      selEl.classList.add('hidden');
      lblEl.textContent = prefix + 'Desativado';
    } else {
      selEl.classList.add('hidden');
      inpEl.classList.remove('hidden');
      inpEl.value = val;
      const map = {
        app: ['Caminho do .exe / .lnk', 'C:\\caminho\\programa.exe'],
        url: ['Endereço do site (URL)', 'https://www.youtube.com/'],
        command: ['Comando CMD', 'DisplaySwitch.exe /extend'],
        hotkey: ['Teclas (ex: win+shift+s)', 'win+shift+s']
      };
      lblEl.textContent = prefix + (map[type] ? map[type][0] : 'Valor');
      inpEl.placeholder = map[type] ? map[type][1] : '';
    }
  }

  // ---- Render Inspector ----
  function renderInspector() {
    const b = ensureSlot(selIdx);
    $('ins-slot').textContent = 'Botão #' + (selIdx + 1) + ' — ' + (b.label || 'Novo');
    $('f-label').value = b.label || '';
    $('f-color').value = b.color || '#0A84FF';
    $('f-confirm').checked = !!b.confirm;

    const ip = $('ico-preview');
    ip.textContent = '';
    if (b.icon && b.icon.type === 'image' && b.icon.value) {
      const im = document.createElement('img'); im.src = b.icon.value; ip.appendChild(im);
    } else {
      ip.innerHTML = GLYPHS[(b.icon && b.icon.value) || 'star'] || GLYPHS.star;
      ip.style.color = b.color || '#0A84FF';
    }

    document.querySelectorAll('#glyph-bar .gbtn').forEach((gb) => {
      gb.classList.toggle('on', b.icon && b.icon.type === 'glyph' && b.icon.value === gb.dataset.g);
    });

    const t1 = (b.action && b.action.type) || 'none';
    $('f-type').value = t1;
    syncActionInput(t1, actionVal(b.action), $('f-val'), $('f-val-sel'), $('f-val-lbl'), '');
    $('f-val-tip').textContent = ACTION_TIPS[t1] || '';

    const t2 = (b.action2 && b.action2.type) || 'none';
    $('f-type2').value = t2;
    syncActionInput(t2, actionVal(b.action2), $('f-val2'), $('f-val2-sel'), $('f-val2-lbl'), 'Longo: ');
  }

  COLORS.forEach((col) => {
    const s = document.createElement('button');
    s.className = 'sw'; s.style.background = col;
    s.addEventListener('click', () => {
      const b = ensureSlot(selIdx); b.color = col;
      markDirty(true); renderGrid(); renderInspector();
    });
    $('btn-swatches').appendChild(s);

    const ts = document.createElement('button');
    ts.className = 'sw'; ts.style.background = col;
    ts.addEventListener('click', () => {
      cfg.accent = col; $('s-accent').value = col;
      document.documentElement.style.setProperty('--accent', col);
      markDirty(true);
    });
    $('theme-swatches').appendChild(ts);
  });

  Object.keys(GLYPHS).forEach((k) => {
    const gb = document.createElement('button');
    gb.className = 'gbtn'; gb.dataset.g = k; gb.title = k;
    gb.innerHTML = GLYPHS[k];
    gb.addEventListener('click', () => {
      const b = ensureSlot(selIdx); b.icon = { type: 'glyph', value: k };
      markDirty(true); renderGrid(); renderInspector();
    });
    $('glyph-bar').appendChild(gb);
  });

  $('f-label').addEventListener('input', (e) => { ensureSlot(selIdx).label = e.target.value; markDirty(true); renderGrid(); $('ins-slot').textContent = 'Botão #' + (selIdx + 1) + ' — ' + e.target.value; });
  $('f-color').addEventListener('input', (e) => { ensureSlot(selIdx).color = e.target.value; markDirty(true); renderGrid(); renderInspector(); });
  $('f-confirm').addEventListener('change', (e) => { ensureSlot(selIdx).confirm = e.target.checked; markDirty(true); });

  $('f-type').addEventListener('change', (e) => {
    const b = ensureSlot(selIdx);
    const nt = e.target.value;
    syncActionInput(nt, '', $('f-val'), $('f-val-sel'), $('f-val-lbl'), '');
    $('f-val-tip').textContent = ACTION_TIPS[nt] || '';
    const v = (nt === 'media' || nt === 'system') ? $('f-val-sel').value : $('f-val').value;
    b.action = makeAction(nt, v);
    markDirty(true);
  });
  $('f-val').addEventListener('input', (e) => { ensureSlot(selIdx).action = makeAction($('f-type').value, e.target.value); markDirty(true); });
  $('f-val-sel').addEventListener('change', (e) => { ensureSlot(selIdx).action = makeAction($('f-type').value, e.target.value); markDirty(true); });

  $('f-type2').addEventListener('change', (e) => {
    const b = ensureSlot(selIdx);
    const nt = e.target.value;
    syncActionInput(nt, '', $('f-val2'), $('f-val2-sel'), $('f-val2-lbl'), 'Longo: ');
    const v = (nt === 'media' || nt === 'system') ? $('f-val2-sel').value : $('f-val2').value;
    b.action2 = makeAction(nt, v);
    markDirty(true); renderGrid();
  });
  $('f-val2').addEventListener('input', (e) => { ensureSlot(selIdx).action2 = makeAction($('f-type2').value, e.target.value); markDirty(true); });
  $('f-val2-sel').addEventListener('change', (e) => { ensureSlot(selIdx).action2 = makeAction($('f-type2').value, e.target.value); markDirty(true); });

  $('btn-pick-app').addEventListener('click', async () => {
    toast('Abrindo seletor de arquivos do Windows…');
    const r = await api('/api/pick-file', {});
    if (r.ok && r.path) {
      const b = ensureSlot(selIdx);
      b.action = { type: 'app', path: r.path, args: '' };
      if (!b.label || b.label === 'Novo Atalho') b.label = r.name || 'App';
      if (r.icon) b.icon = { type: 'image', value: r.icon };
      markDirty(true); renderGrid(); renderInspector();
      toast('Programa selecionado: ' + b.label);
    }
  });

  $('btn-upload-ico').addEventListener('click', () => $('in-file-ico').click());
  $('in-file-ico').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas');
        const sz = 128; cv.width = sz; cv.height = sz;
        const ctx = cv.getContext('2d');
        const sc = Math.min(sz / img.width, sz / img.height);
        const w = img.width * sc, h = img.height * sc;
        ctx.drawImage(img, (sz - w) / 2, (sz - h) / 2, w, h);
        ensureSlot(selIdx).icon = { type: 'image', value: cv.toDataURL('image/png') };
        markDirty(true); renderGrid(); renderInspector();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  $('btn-clear-slot').addEventListener('click', () => {
    slots[selIdx] = null;
    markDirty(true);
    renderGrid();
    toast('Slot #' + (selIdx + 1) + ' limpo (salve para aplicar)');
  });

  $('btn-test-slot').addEventListener('click', async () => {
    await saveConfig(true);
    const b = slots[selIdx];
    if (!b) return;
    const r = await api('/api/press', { id: b.id, long: false });
    toast(r.ok ? 'Executado: ' + b.label : 'Erro: ' + (r.error || 'falha'));
  });

  // ---- Section 2: Quick Actions ----
  function renderQuick() {
    const qg = $('quick-grid');
    qg.textContent = '';
    (cfg.quickActions || []).forEach((q, idx) => {
      const card = document.createElement('div');
      card.className = 'qcard';
      const t = (q.action && q.action.type) || 'command';
      card.innerHTML =
        '<div class="field-row"><div class="field grow"><label>Ação Rápida #' + (idx + 1) + '</label><input class="q-lbl" type="text"></div>' +
        '<div class="field" style="width:62px"><label>Cor</label><input class="q-col" type="color"></div></div>' +
        '<div class="field-row"><div class="field" style="width:148px"><label>Tipo</label><select class="q-type">' +
        '<option value="command">Comando CMD</option><option value="media">Mídia</option><option value="system">Windows</option><option value="app">Programa</option><option value="url">Site / URL</option><option value="hotkey">Atalho Teclado</option></select></div>' +
        '<div class="field grow"><label class="q-vlbl">Destino</label><input class="q-val" type="text"><select class="q-vsel hidden"></select></div></div>' +
        '<label class="chk-row"><input type="checkbox" class="q-conf"><span>Pedir confirmação no celular</span></label>';

      const inL = card.querySelector('.q-lbl'), inC = card.querySelector('.q-col'), selT = card.querySelector('.q-type');
      const inV = card.querySelector('.q-val'), selV = card.querySelector('.q-vsel'), vLbl = card.querySelector('.q-vlbl'), chk = card.querySelector('.q-conf');
      inL.value = q.label || ''; inC.value = q.color || '#0A84FF'; selT.value = t; chk.checked = !!q.confirm;
      syncActionInput(t, actionVal(q.action), inV, selV, vLbl, '');

      inL.addEventListener('input', (e) => { q.label = e.target.value; markDirty(true); });
      inC.addEventListener('input', (e) => { q.color = e.target.value; markDirty(true); });
      chk.addEventListener('change', (e) => { q.confirm = e.target.checked; markDirty(true); });
      selT.addEventListener('change', (e) => {
        const nt = e.target.value;
        syncActionInput(nt, '', inV, selV, vLbl, '');
        q.action = makeAction(nt, (nt === 'media' || nt === 'system') ? selV.value : inV.value);
        markDirty(true);
      });
      inV.addEventListener('input', (e) => { q.action = makeAction(selT.value, e.target.value); markDirty(true); });
      selV.addEventListener('change', (e) => { q.action = makeAction(selT.value, e.target.value); markDirty(true); });
      qg.appendChild(card);
    });
  }

  // ---- Section 3: Games & Launchers ----
  function renderGamesSection() {
    if (!gamesData) return;
    const lc = $('st-launchers');
    lc.textContent = '';
    (gamesData.launchers || []).forEach((l) => {
      const c = document.createElement('div');
      c.className = 'chip';
      c.innerHTML = '<span style="color:' + (l.color || '#fff') + '">[' + l.tag + ']</span><span></span><button class="btn sm">Abrir</button>';
      c.querySelector('span:nth-child(2)').textContent = l.name;
      c.querySelector('button').addEventListener('click', async () => {
        const r = await api('/api/games/launch', { id: l.id });
        toast(r.ok ? 'Abrindo ' + l.name : 'Erro');
      });
      lc.appendChild(c);
    });

    const hiddenSet = new Set(cfg.hiddenGames || []);
    const sg = $('st-games');
    sg.textContent = '';
    const allG = gamesData.allGames || gamesData.games || [];
    if (!allG.length) {
      sg.innerHTML = '<div class="sec-p">Nenhum jogo encontrado ainda. Instale jogos na Steam, Epic, Riot ou Xbox e clique em "Escanear Agora".</div>';
      return;
    }
    allG.forEach((g) => {
      const isHidden = hiddenSet.has(g.id);
      const card = document.createElement('div');
      card.className = 'sg-card' + (isHidden ? ' hidden-game' : '');
      const art = document.createElement('div');
      art.className = 'sg-art';
      if (g.art) {
        const im = document.createElement('img');
        im.src = g.art; im.className = g.artType === 'cover' ? 'cov' : 'ico';
        art.appendChild(im);
      } else {
        art.textContent = '🎮';
      }
      const bd = document.createElement('span');
      bd.className = 'sg-badge'; bd.style.color = g.color || '#fff'; bd.textContent = g.store;
      art.appendChild(bd);
      card.appendChild(art);

      const body = document.createElement('div');
      body.className = 'sg-body';
      const nm = document.createElement('div'); nm.className = 'sg-name'; nm.textContent = g.name;
      const btns = document.createElement('div'); btns.className = 'sg-btns';
      const bp = document.createElement('button'); bp.className = 'btn sm'; bp.textContent = '▶';
      bp.addEventListener('click', () => api('/api/games/launch', { id: g.id }).then(() => toast('Iniciando ' + g.name)));
      const bh = document.createElement('button'); bh.className = 'btn sm'; bh.textContent = isHidden ? 'Mostrar' : 'Ocultar';
      bh.addEventListener('click', () => {
        if (hiddenSet.has(g.id)) hiddenSet.delete(g.id); else hiddenSet.add(g.id);
        cfg.hiddenGames = Array.from(hiddenSet);
        markDirty(true);
        renderGamesSection();
      });
      btns.appendChild(bp); btns.appendChild(bh);
      body.appendChild(nm); body.appendChild(btns);
      card.appendChild(body);
      sg.appendChild(card);
    });
  }

  $('btn-rescan-studio').addEventListener('click', async () => {
    const r = await api('/api/games/rescan', {});
    if (r.ok) { gamesData = r.games; renderGamesSection(); toast('Biblioteca atualizada!'); }
  });

  // ---- Section 4: Settings ----
  function renderSettings() {
    $('s-name').value = cfg.name || 'PULSEDECK';
    $('s-accent').value = cfg.accent || '#FF7A1A';
    document.documentElement.style.setProperty('--accent', cfg.accent || '#FF7A1A');
    $('s-wx-name').value = (cfg.weather && cfg.weather.name) || 'São Paulo, Brasil';
    $('s-browser').value = cfg.phoneBrowser || 'chrome';
    $('s-autoopen').checked = cfg.autoOpenOnPhone !== false;
  }

  $('s-name').addEventListener('input', (e) => { cfg.name = e.target.value; markDirty(true); });
  $('s-accent').addEventListener('input', (e) => { cfg.accent = e.target.value; document.documentElement.style.setProperty('--accent', e.target.value); markDirty(true); });
  $('s-browser').addEventListener('change', (e) => { cfg.phoneBrowser = e.target.value; markDirty(true); });
  $('s-autoopen').addEventListener('change', (e) => { cfg.autoOpenOnPhone = e.target.checked; markDirty(true); });

  $('btn-wx-search').addEventListener('click', async () => {
    const q = $('s-wx-q').value.trim();
    if (q.length < 2) return;
    const r = await api('/api/weather/search?q=' + encodeURIComponent(q));
    const box = $('wx-results');
    box.textContent = '';
    (r.results || []).forEach((it) => {
      const b = document.createElement('button');
      b.className = 'wx-res-btn'; b.textContent = it.name;
      b.addEventListener('click', () => {
        cfg.weather = { name: it.name, lat: it.lat, lon: it.lon };
        $('s-wx-name').value = it.name;
        box.textContent = '';
        markDirty(true);
        toast('Cidade definida: ' + it.name);
      });
      box.appendChild(b);
    });
  });

  $('btn-reset-default').addEventListener('click', async () => {
    if (!window.confirm('Restaurar todas as bandejas e ações rápidas para o padrão original do PulseDeck?')) return;
    const r = await api('/api/config/reset', {});
    if (r.ok) {
      cfg = await api('/api/config/full');
      cfg.trays.forEach(padTray);
      markDirty(false);
      selectTray(0);
      renderQuick();
      renderSettings();
      toast('Configurações padrão restauradas!');
    }
  });

  // ---- Multi-tray bar events ----
  $('btn-add-tray').addEventListener('click', () => {
    const n = cfg.trays.length + 1;
    const nt = { id: 'tray_' + Math.random().toString(36).slice(2, 8), name: 'Bandeja ' + n, buttons: Array(15).fill(null) };
    cfg.trays.push(nt);
    markDirty(true);
    selectTray(cfg.trays.length - 1);
    toast('Nova bandeja criada! Personalize os botões e clique em Salvar.');
  });
  $('tray-name-in').addEventListener('input', (e) => {
    cfg.trays[trayIdx].name = e.target.value;
    markDirty(true);
    renderTrayBar();
  });
  $('btn-tray-left').addEventListener('click', () => {
    if (trayIdx <= 0) return;
    [cfg.trays[trayIdx - 1], cfg.trays[trayIdx]] = [cfg.trays[trayIdx], cfg.trays[trayIdx - 1]];
    markDirty(true);
    selectTray(trayIdx - 1);
  });
  $('btn-tray-right').addEventListener('click', () => {
    if (trayIdx >= cfg.trays.length - 1) return;
    [cfg.trays[trayIdx + 1], cfg.trays[trayIdx]] = [cfg.trays[trayIdx], cfg.trays[trayIdx + 1]];
    markDirty(true);
    selectTray(trayIdx + 1);
  });
  $('btn-tray-del').addEventListener('click', () => {
    if (cfg.trays.length <= 1) return;
    const nm = cfg.trays[trayIdx].name;
    cfg.trays.splice(trayIdx, 1);
    markDirty(true);
    selectTray(Math.max(0, trayIdx - 1));
    toast('Bandeja "' + nm + '" removida (salve para aplicar)');
  });

  // ---- Save & Open Phone ----
  async function saveConfig(silent) {
    cfg.trays.forEach(padTray);
    const r = await api('/api/config', cfg);
    if (r.ok) {
      markDirty(false);
      if (!silent) toast('Salvo e aplicado no celular!');
    }
  }
  $('btn-save').addEventListener('click', () => saveConfig(false));
  $('btn-open-phone').addEventListener('click', async () => {
    const r = await api('/api/open-phone', {});
    toast(r.ok ? 'Painel enviado ao celular!' : (r.error || 'Celular não conectado via USB'));
  });

  // ---- Live Status SSE & Guide Checklist ----
  function setCheck(id, state, ico, text) {
    const el = $(id);
    if (!el) return;
    el.className = 'gchk ' + state;
    el.querySelector('.gchk-ico').textContent = ico;
    $(id + '-s').textContent = text;
  }

  function paintStatus(t, a) {
    if (a) {
      const conn = a.status === 'connected';
      $('st-usb').textContent = conn ? (a.model || 'USB OK') : (a.status === 'unauthorized' ? 'Autorize no celular' : 'Desconectado');
      if (conn) {
        setCheck('chk-usb', 'ok', '✓', (a.model || 'Android') + (a.battery != null ? ' · Bateria ' + a.battery + '%' : ' conectado'));
      } else if (a.status === 'unauthorized') {
        setCheck('chk-usb', 'warn', '!', 'Toque em "Permitir" na tela do celular');
      } else {
        setCheck('chk-usb', 'warn', '!', 'Conecte o cabo USB com Depuração USB ativa');
      }
    }
    if (t && t.cpu) {
      $('st-cpu').textContent = (t.cpu.temp != null ? Math.round(t.cpu.temp) + '°C' : '—') + ' (' + Math.round(t.cpu.load || 0) + '%)';
    }
    if (t) {
      const g = t.gpu;
      if (g) {
        const gName = String(g.name || 'GPU').replace(/NVIDIA GeForce /i, '').replace(/ Laptop GPU/i, '').trim() || 'GPU';
        $('st-gpu-lbl').textContent = gName;
        $('st-gpu').textContent = (g.temp != null ? Math.round(g.temp) + '°C' : '—') + ' (' + Math.round(g.load || 0) + '%)';
        setCheck('chk-gpu', 'ok', '✓', gName + (g.temp != null ? ' · ' + Math.round(g.temp) + '°C' : ' detectada'));
      } else {
        $('st-gpu-lbl').textContent = 'GPU';
        $('st-gpu').textContent = '—';
        setCheck('chk-gpu', 'info', 'i', 'Sem NVIDIA — use LibreHardwareMonitor para AMD/Intel');
      }
    }
    if (t && t.fans) {
      const f = t.fans;
      if (f.cpuRpm != null || f.gpuRpm != null) {
        $('st-fans').textContent = (f.cpuRpm != null ? f.cpuRpm : '—') + ' / ' + (f.gpuRpm != null ? f.gpuRpm : '—') + ' RPM';
      } else if (f.gpuPct != null) {
        $('st-fans').textContent = 'GPU ' + Math.round(f.gpuPct) + '%';
      } else {
        $('st-fans').textContent = '—';
      }
      const lhmActive = (t.cpu && t.cpu.temp != null) || f.cpuRpm != null || f.gpuRpm != null;
      if (lhmActive) {
        setCheck('chk-lhm', 'ok', '✓', 'Sensores ativos (Temp. CPU / Ventoinhas OK)');
      } else {
        setCheck('chk-lhm', 'info', 'i', 'Opcional: ative o LibreHardwareMonitor (porta 8085)');
      }
    }
  }

  async function init() {
    const [full, state] = await Promise.all([api('/api/config/full'), api('/api/state')]);
    cfg = full;
    if (!Array.isArray(cfg.trays) || !cfg.trays.length) {
      cfg.trays = [{ id: 'tray_atalhos', name: 'Atalhos', buttons: cfg.buttons || [] }];
    }
    cfg.trays.forEach(padTray);
    gamesData = state.games;
    selectTray(0);
    renderQuick();
    renderGamesSection();
    renderSettings();
    paintStatus(state.telemetry, state.adb);

    // Show visual welcome tour automatically on the very first run!
    try {
      if (!localStorage.getItem('pulsedeck_onboarded_v1')) {
        openOnb();
      }
    } catch (_) {}

    const es = new EventSource('/api/events?t=' + encodeURIComponent(TOKEN));
    es.addEventListener('telemetry', (e) => { try { paintStatus(JSON.parse(e.data), null); } catch (_) {} });
    es.addEventListener('adb', (e) => { try { paintStatus(null, JSON.parse(e.data)); } catch (_) {} });
    es.addEventListener('games', (e) => { try { gamesData = JSON.parse(e.data); renderGamesSection(); } catch (_) {} });
  }
  init();
})();
