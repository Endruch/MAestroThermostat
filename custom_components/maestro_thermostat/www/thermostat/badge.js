import { svg, openPopup, loadSettings, withSettings } from '../core/maestro-core.js?v=2026.12.0';
import { TP, modeInfo } from './const.js?v=2026.12.0-0f5a7ee4';
import { T_BADGE_STYLE } from './styles.js?v=2026.12.0-0f5a7ee4';
import { themeFor, thermoModel, fmtT, targetText } from './model.js?v=2026.12.0-0f5a7ee4';
import { MaestroThermostatCard } from './card.js?v=2026.12.0-0f5a7ee4';

class MaestroThermostatBadge extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); }
  static getConfigElement() { const e = document.createElement('maestro-thermostat-editor'); e.badge = true; return e; }
  static getStubConfig(hass) { return MaestroThermostatCard.getStubConfig(hass); }
  setConfig(c) {
    if (!c?.entity) throw new Error('Please define the thermostat entities');
    this._raw = c;
    this._configure();
  }

  _configure() {
    this._config = withSettings({ ...this._raw }, this._settings, 'thermostat');
    this._themeKey = null;
    this._icon = null;
    this.shadowRoot.innerHTML = `<style>${T_BADGE_STYLE}</style><div class="b" id="b"><span class="ic" id="ic"></span><span class="cur" id="cur">--</span><span class="tg" id="tg"></span></div>`;
    this._b = this.shadowRoot.getElementById('b');
    this._b.onclick = () => this._openPopup();
    if (this._hass) this._update();
  }
  // shared MAestro settings changed: apply them without a page reload
  _settingsChanged(st) { this._settings = st; if (this._raw) this._configure(); }

  set hass(h) {
    this._hass = h;
    if (!this._settingsReq) {
      this._settingsReq = loadSettings(h, this).then((st) => { if (st) { this._settings = st; this._configure(); } });
    }
    if (this._b) this._update();
    if (this._popup) this._popup.card.hass = h;
  }
  disconnectedCallback() { this._popup?.close(); }
  _update() {
    const m = thermoModel(this._hass, this._config);
    if (!m.ok) return;
    const mi = modeInfo(m.mode, this._config), off = m.mode === 'off';
    const { key, th: make } = themeFor(this._config, m.mode);
    if (key !== this._themeKey) {
      this._themeKey = key;
      this._b.style.cssText = make().vars;
    }
    this._b.classList.toggle('off', off);
    this._b.style.setProperty('--c', mi.color);
    const icon = svg(off ? TP.thermo : mi.icon);
    if (this._icon !== icon) { this._icon = icon; this.shadowRoot.getElementById('ic').innerHTML = icon; }
    this.shadowRoot.getElementById('cur').textContent = `${fmtT(m.cur)}${m.unit}`;
    this.shadowRoot.getElementById('tg').textContent = off ? mi.label : (m.target.t != null || m.target.low != null ? `→ ${targetText(m.target)}°` : mi.label);
  }
  _openPopup() { openPopup(this, 'maestro-thermostat-card', this._config); }

}

export { MaestroThermostatBadge };
