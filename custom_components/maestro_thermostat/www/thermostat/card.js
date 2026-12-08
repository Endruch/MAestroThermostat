import { P, svg, clamp, esc, STYLE, withAlpha, loadSettings, withSettings } from '../core/maestro-core.js?v=2026.12.0';
import { TP, THERMOS_SVG, modeInfo } from './const.js?v=2026.12.0-0f5a7ee4';
import { T_STYLE } from './styles.js?v=2026.12.0-0f5a7ee4';
import { themeFor, convT, haUnit, dispUnit, toHa, fromHa, quietErr, thermoModel, thermoSetMode, thermoSetTarget, fmtT, targetText } from './model.js?v=2026.12.0-0f5a7ee4';

class MaestroThermostatCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._panel = null;
    this._hist = { temp: [], hum: [] };
    this._metric = 'temp';
  }

  _setMetric(m) {
    if (this._metric === m) return;
    this._metric = m;
    this._els.tgBox.classList.toggle('on', m === 'temp');
    this._els.humBox.classList.toggle('on', m === 'hum');
    this._drawGraph();
  }

  static getConfigElement() { return document.createElement('maestro-thermostat-editor'); }
  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states || {}).filter((id) => id.startsWith('climate.'));
    return { entity: ids.find((id) => !['unavailable', 'unknown'].includes(hass.states[id].state)) || ids[0] || 'climate.thermostat' };
  }

  setConfig(config) {
    if (!config?.entity) throw new Error('Please define "entity" (a climate entity)');
    this._raw = config;
    this._configure();
  }

  _configure() {
    this._config = { hours: 24, show_multiroom: true, ...withSettings(this._raw, this._settings, 'thermostat') };
    this._themeKey = null;
    this._remember = null;
    this._targetsAsked = false;
    this._winTxt = null;
    this._build();
    if (this._hass) { this._update(); this._targetsAsked = true; this._loadTargets(); }
  }

  // shared MAestro settings changed: apply them without a page reload
  _settingsChanged(st) { this._settings = st; if (this._raw) this._configure(); }

  set hass(h) {
    this._hass = h;
    if (!this._settingsReq) {
      this._settingsReq = loadSettings(h, this).then((st) => { if (st) { this._settings = st; this._configure(); } });
    }
    if (!this._els) return;
    this._update();
    if (!this._targetsAsked) { this._targetsAsked = true; this._loadTargets(); }
    if (this._panel === 'rooms') this._updateRooms();
    if (Date.now() - (this._histAt || 0) > 10 * 60 * 1000) this._loadHistory();
  }

  getCardSize() { return 3; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 12, min_rows: 3 }; }
  connectedCallback() { this._observe(); }
  disconnectedCallback() { this._ro?.disconnect(); this._watchOutside(false); }

  _observe() {
    this._ro?.disconnect();
    if (!this.isConnected || !this._els) return;
    this._ro = new ResizeObserver(() => { this._drawGraph(); this._placeWin(); });
    this._ro.observe(this._els.graph);
  }

  _placeWin() {
    const e = this._els, bar = e?.winbar;
    if (!bar || bar.hidden) return;
    const card = e.card.getBoundingClientRect();
    const sep = this.shadowRoot.querySelector('.t-sep').getBoundingClientRect();
    const btn = (e.rooms || e.power).getBoundingClientRect();
    if (!card.width) return;
    bar.style.left = `${Math.round(sep.right - card.left + 12)}px`;
    bar.style.right = `${Math.round(card.right - btn.left + 6)}px`;
    const txt = this._winTxt || '';
    const span = document.createElement('span');
    span.textContent = txt;
    e.win.replaceChildren(span);
    bar.classList.remove('scroll');
    const box = bar.firstElementChild;
    if (e.win.scrollWidth > box.clientWidth - 20 + 1) {
      bar.classList.add('scroll');
      e.win.append(span.cloneNode(true));
      bar.style.setProperty('--t-dur', `${Math.max(5, span.offsetWidth / 30)}s`);
    }
  }

  _state(id) { return this._hass?.states?.[id]; }
  _model() { return thermoModel(this._hass, this._config); }

  _build() {
    const c = this._config;
    this.shadowRoot.innerHTML = `
      <style>${STYLE}${T_STYLE}</style>
      <ha-card id="card" class="thermo">
        <div class="bg"></div><div class="shade"></div>
        <div class="content t-content">
          <div class="t-left">
            <div class="t-big"><span class="t-num" id="val">--</span><span class="t-unit" id="unit"></span></div>
            <div class="t-label" id="label">Room</div>
            <div class="t-btns" id="btns">
              <button class="tbtn" id="minus">${svg(TP.minus)}</button>
              <button class="tbtn" id="plus">${svg(TP.plus)}</button>
            </div>
            <div class="t-edges" id="edges" hidden>
              <button class="t-edge hi" id="edgeHi" title="Cool to">${svg(TP.cool)}<span id="hiVal">--</span></button>
              <button class="t-edge lo" id="edgeLo" title="Heat to">${svg(TP.heat)}<span id="loVal">--</span></button>
            </div>
          </div>
          <div class="t-sep"></div>
          <div class="t-right">
            <div class="t-stats">
              <button class="t-stat on" id="tgBox" title="Target · room temperature graph"><span class="t-ico">${svg(TP.home)}</span><span id="target">--</span></button>
              <span class="t-sdiv" id="sdiv"></span>
              <button class="t-stat hum" id="humBox" title="Humidity graph"><span class="t-ico">${svg(TP.drop)}</span><span id="hum">--</span></button>
            </div>
            <div class="t-graph"><canvas id="graph"></canvas><div class="t-empty" id="empty" hidden>No history yet</div></div>
          </div>
        </div>
        <div class="t-offtemp"><div class="t-big"><span class="t-num" id="offVal">--</span><span class="t-unit" id="offUnit"></span></div><div class="t-offlbl" id="offLbl"></div></div>
        <div class="panel" id="panel"></div>
        <div class="t-winbar" id="winbar" hidden><div class="t-winbox"><span class="t-win" id="win"></span></div></div>
        <div class="t-tr">
          ${c.show_multiroom ? `<button class="btn sm" id="roomsBtn">${THERMOS_SVG}</button><span class="divider"></span>` : ''}
          <button class="btn sm power t-power" id="powerBtn">${svg(P.power)}</button>
        </div>
      </ha-card>`;
    const $ = (id) => this.shadowRoot.getElementById(id);
    this._els = {
      card: $('card'), val: $('val'), unit: $('unit'), label: $('label'), btns: $('btns'), hum: $('hum'), humBox: $('humBox'), sdiv: $('sdiv'),
      tgBox: $('tgBox'), target: $('target'), edges: $('edges'), edgeLo: $('edgeLo'), edgeHi: $('edgeHi'), loVal: $('loVal'), hiVal: $('hiVal'), win: $('win'), winbar: $('winbar'), graph: $('graph'), empty: $('empty'), offVal: $('offVal'), offUnit: $('offUnit'), offLbl: $('offLbl'),
      power: $('powerBtn'), rooms: $('roomsBtn'), panel: $('panel'),
    };
    $('minus').onclick = () => this._adjust(-1);
    $('plus').onclick = () => this._adjust(1);
    this._els.power.onclick = () => this._togglePanel('modes');
    this._els.tgBox.onclick = () => this._setMetric('temp');
    this._els.edgeLo.onclick = () => this._pickTarget('heat');
    this._els.edgeHi.onclick = () => this._pickTarget('cool');
    this._els.humBox.onclick = () => this._setMetric('hum');
    if (this._els.rooms) this._els.rooms.onclick = () => this._togglePanel('rooms');
    this._observe();
    this._histAt = 0;
  }

  _applyTheme(mode) {
    const { key, th: make } = themeFor(this._config, mode);
    if (key === this._themeKey) return;
    this._themeKey = key;
    const th = make();
    this._theme = th;
    const card = this._els.card;
    card.style.cssText = `--mmp-blur:0px;${th.vars}`;
    card.className = card.className.replace(/\btheme-\S+/g, '').trim() + ` ${th.cls}`;
    this._drawGraph();
  }

  _update() {
    const m = this._model();
    const e = this._els;
    if (!m.ok) { e.val.textContent = '--'; e.label.textContent = 'Entity not found'; return; }
    const off = m.mode === 'off' || m.mode === 'unavailable';
    const mi = modeInfo(m.mode, this._config);
    this._applyTheme(m.mode);
    this._updateRoomsBtn();
    e.card.classList.toggle('off', off);
    e.card.style.setProperty('--t-mode', mi.color);
    e.card.style.setProperty('--t-num', mi.strong);
    e.val.parentElement.classList.toggle('moded', !off);
    e.power.classList.toggle('on', !off);
    e.power.title = `${m.name || ''} · ${mi.label}`;
    e.unit.textContent = m.unit; e.offUnit.textContent = m.unit;
    const tg = this._pending || m.target;
    const hasTarget = m.mode !== 'fan_only' && (tg.t != null || tg.low != null || tg.high != null);
    e.btns.hidden = !hasTarget;
    e.tgBox.hidden = !hasTarget;
    const range = tg.t == null && (tg.low != null || tg.high != null);
    if (range) { if (!this._edge) this._edge = m.action === 'cooling' ? 'high' : 'low'; }
    else this._edge = m.mode === 'heat' ? 'low' : m.mode === 'cool' ? 'high' : null;
    const edgeVal = range ? (this._edge === 'high' ? tg.high : tg.low) : tg.t;
    this._rememberTarget(m, tg);
    if (this._showTarget && hasTarget) {
      e.val.textContent = fmtT(edgeVal);
      e.label.textContent = this._edge === 'high' ? 'Cool to' : this._edge === 'low' ? 'Heat to' : 'Target';
      e.label.classList.add('set');
      e.label.classList.remove('act');
    } else {
      e.val.textContent = fmtT(m.cur);
      e.label.classList.remove('set');
      // what the thermostat is doing right now, like Nest: Heating / Cooling / Fan in the mode's color
      const act = { heating: ['Heating', 'peach'], cooling: ['Cooling', 'blue'], fan: ['Fan', 'mint'], drying: ['Drying', 'sand'] }[m.action];
      e.label.textContent = act ? act[0] : '';
      e.label.classList.toggle('act', !!act);
      if (act) e.label.style.setProperty('--t-act', `var(--mmp-a-${act[1]})`);
    }
    if (this._showTarget && this._edge) e.card.style.setProperty('--t-num', `var(${this._edge === 'high' ? '--mmp-a-blue' : '--mmp-a-peach'})`);
    const winTxt = m.windowOpen ? m.windowOpen.map((n) => `${n} open`).join('  ·  ') : '';
    if (winTxt !== this._winTxt) { this._winTxt = winTxt; e.winbar.hidden = !winTxt; e.winbar.title = winTxt; this._placeWin(); requestAnimationFrame(() => requestAnimationFrame(() => this._placeWin())); setTimeout(() => this._placeWin(), 400); }
    e.offVal.textContent = fmtT(m.cur);
    e.offLbl.textContent = m.mode === 'unavailable' ? mi.label : '';
    const rem = { ...(this._remember || {}) };
    if (m.own.heat != null) rem.heat = m.own.heat;
    if (m.own.cool != null) rem.cool = m.own.cool;
    const heatVal = range ? tg.low : m.mode === 'heat' ? tg.t : rem.heat;
    const coolVal = range ? tg.high : m.mode === 'cool' ? tg.t : rem.cool;
    // the heat / cool edge buttons only in Heat / Cool (auto), where they pick which edge − / + moves
    const showLo = range;
    const showHi = range;
    const showEdges = showLo || showHi;
    e.card.classList.toggle('range', showEdges);
    e.edges.hidden = !showEdges;
    e.edgeLo.hidden = !showLo;
    e.edgeHi.hidden = !showHi;
    const running = m.action === 'heating' ? 'heat' : m.action === 'cooling' ? 'cool' : null;
    e.card.classList.toggle('run-heat', running === 'heat');
    e.card.classList.toggle('run-cool', running === 'cool');
    if (running) e.card.style.setProperty('--t-glow', `var(${running === 'heat' ? '--mmp-a-peach' : '--mmp-a-blue'})`);
    e.edgeLo.title = running === 'heat' ? 'Heating now' : 'Heat to';
    e.edgeHi.title = running === 'cool' ? 'Cooling now' : 'Cool to';
    e.edgeLo.classList.toggle('on', this._edge === 'low');
    e.edgeHi.classList.toggle('on', this._edge === 'high');
    const short = (v) => fmtT(v).replace(/\.0$/, '');
    e.loVal.textContent = `${short(heatVal)}°`;
    e.hiVal.textContent = `${short(coolVal)}°`;
    e.target.textContent = range ? `${short(tg.low)}–${short(tg.high)}${m.unit}` : `${targetText(tg)}${m.unit}`;
    e.humBox.hidden = m.hum == null; e.sdiv.hidden = m.hum == null || !hasTarget;
    e.hum.textContent = m.hum == null ? '' : `${Math.round(m.hum)}%`;
    if (m.hum == null && this._metric === 'hum') this._setMetric('temp');
    e.tgBox.classList.toggle('on', this._metric === 'temp');
    let changed = false;
    for (const [k, v] of [['temp', m.cur], ['hum', m.hum]]) {
      const arr = this._hist[k];
      if (arr.length && v != null && Date.now() - arr[arr.length - 1].t > 60000) { arr.push({ t: Date.now(), v: +v }); changed = true; }
    }
    if (changed) this._drawGraph();
  }

  _targetUnit() {
    const c = this._config;
    return haUnit(this._hass);
  }

  async _loadTargets() {
    if (!this._hass?.config?.components?.includes('maestro_thermostat')) return;
    const id = this._config.entity;
    if (!id) return;
    try {
      const r = await this._hass.callWS({ type: 'maestro_thermostat/thermostat/targets', entity_id: id });
      const from = this._targetUnit(), to = dispUnit(this._hass, this._config);
      const cv = (v) => (v == null ? v : Math.round(convT(v, from, to) * 10) / 10);
      this._remember = { heat: cv(r.heat), cool: cv(r.cool) };
      this._update();
    } catch (_) { /* older integration: no memory */ }
  }

  _rememberTarget(m, tg) {
    if (!['heat', 'cool'].includes(m.mode) || tg.t == null || this._pending || m.preset) return;
    const rem = (this._remember ||= {});
    if (rem[m.mode] != null && Math.abs(rem[m.mode] - tg.t) < 0.05) return;
    this._saveTarget(m.mode, tg.t);
    this._pushOther(m.mode, tg.t);
  }

  _saveTarget(mode, t) {
    (this._remember ||= {})[mode] = t;
    if (!this._hass?.config?.components?.includes('maestro_thermostat')) return;
    const id = this._config.entity;
    const v = Math.round(convT(t, dispUnit(this._hass, this._config), this._targetUnit()) * 10) / 10;
    this._hass.callWS({ type: 'maestro_thermostat/thermostat/targets/set', entity_id: id, mode, temperature: v }).catch(() => {});
  }

  // cooling never aims above the heating target, heating never below the cooling target:
  // moving one past the other takes the other along
  _pushOther(mode, t) {
    const rem = this._remember || {};
    if (mode === 'heat' && rem.cool != null && t < rem.cool) this._saveTarget('cool', t);
    if (mode === 'cool' && rem.heat != null && t > rem.heat) this._saveTarget('heat', t);
  }

  _pickTarget(mode) {
    const m = this._model();
    const range = m.target.t == null && (m.target.low != null || m.target.high != null);
    if (range) { this._edge = mode === 'cool' ? 'high' : 'low'; this._update(); return; }
    if (m.mode !== mode) this._switchMode(mode);
  }

  async _switchMode(mode) {
    const c = this._config, m = this._model(), t = (this._remember || {})[mode];
    try {
      // a preset (eco …) owns the target: only change the mode
      if (!['heat', 'cool'].includes(mode) || t == null || m.preset) { await thermoSetMode(this._hass, c, mode); return; }
      // leaving the fan-only state of a thermostat without that mode also turns its fan off
      if (m.virtualFan && m.mode === 'fan_only') await thermoSetMode(this._hass, c, mode);
      await this._hass.callService('climate', 'set_temperature', { entity_id: c.entity, hvac_mode: mode, temperature: toHa(this._hass, c, t) });
    } catch (_) { /* toast shown by Home Assistant */ }
  }

  _adjust(dir) {
    const m = this._model();
    if (!m.ok || m.mode === 'off' || m.mode === 'unavailable') return;
    const hass = this._hass, c = this._config;
    const cur = this._pending || m.target;
    const lim = (v) => Math.round(clamp(v, m.min, m.max) * 10) / 10;
    // what Home Assistant will keep: whole °F when it runs in °F, even if the card shows °C
    const snap = (v) => lim(fromHa(hass, c, toHa(hass, c, v)));
    // one step; more if Home Assistant would round it back to the value it already has
    const r = (v) => {
      let nv = v;
      for (let k = 1; k <= 5; k++) {
        nv = lim(Math.round((v + dir * k * m.step) / m.step) * m.step);
        if (toHa(hass, c, nv) !== toHa(hass, c, v)) break;
      }
      return snap(nv);
    };
    if (cur.t != null) {
      this._pending = { t: r(cur.t) };
      if (['heat', 'cool'].includes(m.mode) && !m.preset) this._pushOther(m.mode, this._pending.t);
    }
    else if (cur.low != null || cur.high != null) {
      // the moved edge pushes the other one so the range keeps its gap
      const gap = m.step * 2 - 0.05;
      let { low, high } = cur;
      if (this._edge === 'high') {
        high = r(high);
        if (low != null && high - low < gap) low = snap(high - m.step * 2);
        if (low != null && high - low < gap) high = snap(low + m.step * 2);
      } else {
        low = r(low);
        if (high != null && high - low < gap) high = snap(low + m.step * 2);
        if (high != null && high - low < gap) low = snap(high - m.step * 2);
      }
      this._pending = { low, high };
    } else this._pending = null;
    if (!this._pending) return;
    this._showTarget = true;
    this._update();
    clearTimeout(this._sendT);
    this._sendT = setTimeout(() => {
      if (!this._pending) return;
      thermoSetTarget(hass, c, this._pending).catch(() => {
        clearTimeout(this._showT);
        this._showTarget = false; this._pending = null; this._update();
      });
    }, 700);
    clearTimeout(this._showT);
    this._showT = setTimeout(() => { this._showTarget = false; this._pending = null; this._update(); }, 2500);
  }

  async _fetchSeries(id, attr) {
    const hours = Math.max(1, Number(this._config.hours) || 24);
    const res = await this._hass.callWS({
      type: 'history/history_during_period',
      start_time: new Date(Date.now() - hours * 3600 * 1000).toISOString(),
      entity_ids: [id], minimal_response: !attr, no_attributes: !attr, significant_changes_only: false,
    });
    let lastAttr = null;
    return (res?.[id] || []).map((r) => {
      const t = r.lu ? r.lu * 1000 : Date.parse(r.last_updated || r.last_changed);
      let v;
      if (!attr) v = parseFloat(r.s ?? r.state);
      else { const at = r.a || r.attributes || lastAttr; lastAttr = at; v = at ? parseFloat(at[attr]) : NaN; }
      return { t, v };
    }).filter((p) => Number.isFinite(p.v) && Number.isFinite(p.t));
  }

  async _loadHistory() {
    if (!this._hass) return;
    this._histAt = Date.now();
    const c = this._config;
    const m = this._model();
    const to = dispUnit(this._hass, c);
    try {
      const sensor = c.temperature_entity;
      const temp = sensor ? await this._fetchSeries(sensor) : (c.entity ? await this._fetchSeries(c.entity, 'current_temperature') : []);
      const srcUnit = sensor ? this._state(sensor)?.attributes.unit_of_measurement : haUnit(this._hass);
      this._hist.temp = temp.map((p) => ({ t: p.t, v: convT(p.v, srcUnit, to) }));
      if (m.cur != null) this._hist.temp.push({ t: Date.now(), v: +m.cur });
    } catch (_) { this._hist.temp = []; }
    try {
      const hs = c.humidity_entity;
      this._hist.hum = hs ? await this._fetchSeries(hs) : (c.entity && m.hum != null ? await this._fetchSeries(c.entity, 'current_humidity') : []);
      if (m.hum != null) this._hist.hum.push({ t: Date.now(), v: +m.hum });
    } catch (_) { this._hist.hum = []; }
    this._drawGraph();
  }

  _drawGraph() {
    const cv = this._els?.graph;
    if (!cv || !this._theme) return;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const pts = this._hist[this._metric] || [];
    this._els.empty.hidden = pts.length > 1;
    if (pts.length < 2) return;
    const hours = Math.max(1, Number(this._config.hours) || 24);
    const t1 = Date.now(), t0 = t1 - hours * 3600 * 1000;
    const buckets = Math.min(60, Math.max(12, Math.floor(w / 10)));
    const series = [];
    let lastV = pts[0].v;
    for (let b = 0; b <= buckets; b++) {
      const ts = t0 + ((t1 - t0) * b) / buckets, te = ts + (t1 - t0) / buckets;
      const inB = pts.filter((p) => p.t >= ts && p.t < te);
      if (inB.length) lastV = inB.reduce((s, p) => s + p.v, 0) / inB.length;
      else { const before = pts.filter((p) => p.t < ts); if (before.length) lastV = before[before.length - 1].v; }
      series.push({ t: ts, v: lastV });
    }
    const vs = series.map((p) => p.v);
    let lo = Math.min(...vs), hi = Math.max(...vs);
    const minSpan = this._metric === 'hum' ? 10 : 2;
    if (hi - lo < minSpan) { const mid = (hi + lo) / 2; lo = mid - minSpan / 2; hi = mid + minSpan / 2; }
    const padTop = 10, padBot = 22;
    const xOf = (t) => ((t - t0) / (t1 - t0)) * w;
    const yOf = (v) => padTop + (1 - (v - lo) / (hi - lo)) * (h - padTop - padBot);
    const xy = series.map((p) => [xOf(p.t), yOf(p.v)]);
    const mode = this._model().mode;
    const color = this._metric === 'hum' ? this._theme.p.x.slate : mode && mode !== 'off' ? modeInfo(mode, this._config).color : `rgb(${this._theme.accent})`;
    const path = () => {
      ctx.moveTo(xy[0][0], xy[0][1]);
      for (let i = 0; i < xy.length - 1; i++) {
        const p0 = xy[i - 1] || xy[i], p1 = xy[i], p2 = xy[i + 1], p3 = xy[i + 2] || p2;
        ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
      }
    };
    const grad = ctx.createLinearGradient(0, padTop, 0, h - padBot);
    grad.addColorStop(0, withAlpha(color, 0.38));
    grad.addColorStop(1, withAlpha(color, 0));
    ctx.beginPath(); path(); ctx.lineTo(w, h - padBot); ctx.lineTo(0, h - padBot); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath(); path();
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    const fg = this._theme.fg;
    ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const t = t0 + ((t1 - t0) * (i + 0.5)) / 3;
      const d = new Date(t);
      const x = xOf(t);
      ctx.fillStyle = `rgba(${fg},.55)`;
      ctx.fillText(`${String(d.getHours()).padStart(2, '0')}:00`, x, h - 5);
      ctx.strokeStyle = `rgba(${fg},.08)`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(Math.round(x) + 0.5, padTop); ctx.lineTo(Math.round(x) + 0.5, h - padBot); ctx.stroke();
    }
    const maxI = vs.indexOf(Math.max(...vs));
    const peak = maxI > 0 && maxI < xy.length - 1 && Math.max(...vs) - Math.min(...vs) >= 0.05;
    for (const i of peak ? [maxI, xy.length - 1] : [xy.length - 1]) {
      const [x, y] = xy[i];
      ctx.beginPath(); ctx.arc(Math.min(x, w - 6), y, 5, 0, Math.PI * 2);
      ctx.fillStyle = this._theme.p.panel; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = i === maxI ? color : `rgb(${fg})`; ctx.stroke();
    }
  }

  _watchOutside(on) {
    if (on && !this._outside) {
      this._outside = (e) => { if (this._panel && !e.composedPath().includes(this)) this._togglePanel(this._panel); };
      this._escKey = (e) => { if (e.key === 'Escape' && this._panel) this._togglePanel(this._panel); };
      document.addEventListener('pointerdown', this._outside, true);
      document.addEventListener('keydown', this._escKey);
    } else if (!on && this._outside) {
      document.removeEventListener('pointerdown', this._outside, true);
      document.removeEventListener('keydown', this._escKey);
      this._outside = null;
    }
  }

  _togglePanel(kind) {
    const p = this._els.panel;
    const close = this._panel === kind;
    this._panel = close ? null : kind;
    this._watchOutside(!!this._panel);
    p.classList.toggle('open', !close);
    if (close) return;
    p.className = `panel open p-${kind}`;
    if (kind === 'modes') this._renderModes(); else this._renderRooms();
    p.onclick = (e) => { if (e.target === p || e.target.classList.contains('modes') || e.target.classList.contains('list')) this._togglePanel(this._panel); };
  }

  _renderModes() {
    const m = this._model();
    const modes = m.modes.slice().sort((x, y) => (x === 'off' ? -1 : y === 'off' ? 1 : 0));
    this._els.panel.innerHTML = `<div class="modes">
      <div class="mode-row">${modes.map((x) => { const mi = modeInfo(x, this._config); return `<button class="mode ${x === m.mode ? 'on' : ''}" data-mode="${esc(x)}" style="--c:${mi.color}">${svg(mi.icon)}${esc(mi.label)}</button>`; }).join('')}</div>
      ${m.fanModes.length && this._config.show_fan_speed !== false ? `<div class="fan-row"><span>Fan</span>${m.fanModes.map((f) => `<button class="tab ${f === m.fanMode ? 'on' : ''}" data-fan="${esc(f)}">${esc(String(f).replace(/_/g, ' '))}</button>`).join('')}</div>` : ''}
    </div>`;
    this._els.panel.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { this._switchMode(b.dataset.mode); this._togglePanel('modes'); }; });
    this._els.panel.querySelectorAll('[data-fan]').forEach((b) => {
      b.onclick = () => {
        this._hass.callService('climate', 'set_fan_mode', { entity_id: this._config.entity, fan_mode: b.dataset.fan }).catch(quietErr);
        this._els.panel.querySelectorAll('[data-fan]').forEach((x) => x.classList.toggle('on', x === b));
      };
    });
  }

  _thermostats() {
    const main = this._config.entity;
    if (Array.isArray(this._config.thermostats) && this._config.thermostats.length) {
      // the card's own thermostat always leads the list, even if the shared list was saved before it existed
      return [main, ...this._config.thermostats.filter((id) => id !== main)].filter((id) => this._state(id));
    }
    return Object.keys(this._hass.states).filter((id) => id.startsWith('climate.') && (id === main || !['unavailable', 'unknown'].includes(this._hass.states[id].state)) && !this._hass.entities?.[id]?.hidden)
      .sort((x, y) => (x === main ? -1 : y === main ? 1 : (this._state(x).attributes.friendly_name || x).localeCompare(this._state(y).attributes.friendly_name || y)));
  }

  _renderRooms() {
    const ids = this._thermostats();
    this._els.panel.innerHTML = `<div class="col"><div class="list rooms">${ids.length ? ids.map((id) => `
      <div class="troom" data-id="${esc(id)}">
        <span class="tn">${esc(this._state(id).attributes.friendly_name || id)}</span>
        <span class="tc"></span>
        <button class="btn xs mini" data-d="-1">${svg(TP.minus)}</button>
        <span class="tt"></span>
        <button class="btn xs mini" data-d="1">${svg(TP.plus)}</button>
        <button class="btn xs tpw">${svg(P.power)}</button>
      </div>
      <div class="tmodes" data-for="${esc(id)}" hidden></div>`).join('') : '<div class="msg">No other thermostats</div>'}</div></div>`;
    this._els.panel.querySelectorAll('.troom').forEach((row) => {
      const id = row.dataset.id;
      row.querySelectorAll('[data-d]').forEach((b) => {
        b.onclick = () => {
          const st = this._state(id); if (!st) return;
          const a = st.attributes; const step = +a.target_temp_step || 0.5;
          const lim = (v) => Math.round(clamp(v, a.min_temp ?? 5, a.max_temp ?? 35) * 10) / 10;
          const d = +b.dataset.d * step;
          if (a.temperature == null) {
            if (a.target_temp_low == null || a.target_temp_high == null) return;
            const base = row._t ? row._v : { low: +a.target_temp_low, high: +a.target_temp_high };
            const v = { low: lim(base.low + d), high: lim(base.high + d) };
            row._v = v;
            row.querySelector('.tt').textContent = `${fmtT(v.low)}–${fmtT(v.high)}`;
            clearTimeout(row._t);
            row._t = setTimeout(() => { this._hass.callService('climate', 'set_temperature', { entity_id: id, target_temp_low: v.low, target_temp_high: v.high }).catch(quietErr); row._t = null; }, 600);
            return;
          }
          const base = row._t ? row._v : +a.temperature;
          const v = lim(base + d);
          row._v = v;
          row.querySelector('.tt').textContent = `${fmtT(v)}°`;
          clearTimeout(row._t);
          row._t = setTimeout(() => { this._hass.callService('climate', 'set_temperature', { entity_id: id, temperature: v }).catch(quietErr); row._t = null; }, 600);
        };
      });
      row.querySelector('.tpw').onclick = () => {
        const st = this._state(id); if (!st) return;
        const box = row.nextElementSibling;
        const open = box.hidden;
        this._els.panel.querySelectorAll('.tmodes').forEach((x) => { x.hidden = true; });
        if (!open) return;
        const modes = (st.attributes.hvac_modes || ['off', 'heat', 'cool']).filter((x) => x !== 'dry').sort((x, y) => (x === 'off' ? -1 : y === 'off' ? 1 : 0));
        box.innerHTML = modes.map((md) => { const mi = modeInfo(md, this._config); return `<button class="tmode ${md === st.state ? 'on' : ''}" data-m="${esc(md)}" style="--c:${mi.color};--cb:${withAlpha(mi.color, 0.2)}">${svg(mi.icon)}${esc(mi.label)}</button>`; }).join('');
        box.hidden = false;
        box.querySelectorAll('[data-m]').forEach((b) => {
          b.onclick = () => { Promise.resolve(thermoSetMode(this._hass, { entity: id }, b.dataset.m)).catch(quietErr); box.hidden = true; };
        });
      };
    });
    this._updateRooms();
  }

  _updateRooms() {
    this._els.panel.querySelectorAll('.troom').forEach((row) => {
      const st = this._state(row.dataset.id); if (!st) return;
      const a = st.attributes; const off = st.state === 'off';
      const mi = modeInfo(st.state, this._config);
      row.classList.toggle('off', off);
      row.style.setProperty('--c', mi.color);
      row.querySelector('.tc').textContent = a.current_temperature != null ? `${fmtT(a.current_temperature)}°` : '';
      if (!row._t) row.querySelector('.tt').textContent = a.temperature != null ? `${fmtT(a.temperature)}°` : (a.target_temp_low != null ? `${fmtT(a.target_temp_low)}–${fmtT(a.target_temp_high)}` : '');
      const pw = row.querySelector('.tpw'); pw.classList.toggle('on', !off); pw.title = mi.label;
    });
    this._updateRoomsBtn();
  }

  _updateRoomsBtn() {
    if (!this._els.rooms) return;
    const others = this._thermostats().filter((id) => id !== this._config.entity);
    const active = others.some((id) => { const s = this._state(id); return s && s.state !== 'off' && ['heating', 'cooling', 'fan'].includes(s.attributes.hvac_action); });
    this._els.rooms.classList.toggle('playing', active);
  }
}

export { MaestroThermostatCard };
