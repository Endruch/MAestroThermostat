import { THEME_NAMES, THEME_LABELS, paletteOf } from '../core/maestro-core.js?v=2026.12.1';

const THERMO_TEXT = {
  entity: 'Climate entity',
  temperature_entity: 'Room temperature sensor', humidity_entity: 'Humidity sensor (optional)',
  window_entities: 'Window / door sensors (optional)', h_window_entities: 'An open one shows its name in the top right corner.',
  modes: 'Modes to show', h_modes: 'Untick a mode to hide it in the card.', show_fan_speed: 'Show the fan choice in the mode panel', h_show_fan_speed: 'The "Fan auto / on" (or speeds) row under the mode buttons.', unit: 'Temperature unit', step: '− / + step', step_value: 'Step size', h_step_value: 'Any value in tenths, for example 0.1, 0.5 or 1.5.', hours: 'Graph period', show_multiroom: 'Other thermostats button', thermostats: 'Thermostats in that list (empty = all)',
  theme: 'Color palette', color_by_mode: 'Color the card by mode (heat, cool, auto, fan, off)',
  g_main: 'Thermostat', g_look: 'Appearance', g_more: 'Graph & other thermostats',
  h_temperature_entity: 'Used for the big number and the graph. For a climate entity it is optional (the thermostat\'s own reading is used).',
};

const MODE_OPTIONS = [['heat', 'Heat'], ['cool', 'Cool'], ['heat_cool', 'Heat / Cool (auto)'], ['fan_only', 'Fan']];

function fanChoices(hass, id) {
  const a = hass?.states?.[id]?.attributes;
  if (!a) return true;
  const fans = a.fan_modes || [];
  const virtual = !(a.hvac_modes || []).includes('fan_only') && fans.includes('on');
  return fans.length > 0 && !(virtual && fans.every((f) => ['on', 'off', 'auto'].includes(f)));
}

function supportedModes(hass, id) {
  const a = hass?.states?.[id]?.attributes;
  if (!a) return MODE_OPTIONS.map(([v]) => v);
  const hv = a.hvac_modes || [];
  const fan = hv.includes('fan_only') || (a.fan_modes || []).includes('on');
  return MODE_OPTIONS.map(([v]) => v).filter((v) => (v === 'fan_only' ? fan : v === 'heat_cool' ? hv.includes('heat_cool') || hv.includes('auto') : hv.includes(v)));
}

class MaestroThermostatEditor extends HTMLElement {
  setConfig(config) { this._config = config; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }

  _schema(d) {
    const ent = (name, domains, required, extra = {}) => ({ name, required, selector: { entity: { filter: [{ domain: domains, ...extra }] } } });
    const main = [
      ent('entity', 'climate', true),
      ent('temperature_entity', 'sensor', false, { device_class: 'temperature' }),
      ent('humidity_entity', 'sensor', false, { device_class: 'humidity' }),
      { name: 'window_entities', selector: { entity: { multiple: true, filter: [{ domain: 'binary_sensor' }] } } },
      { name: 'modes', selector: { select: { multiple: true, mode: 'list', options: MODE_OPTIONS.filter(([v]) => supportedModes(this._hass, d.entity).includes(v)).map(([value, label]) => ({ value, label })) } } },
      ...(fanChoices(this._hass, d.entity) ? [{ name: 'show_fan_speed', selector: { boolean: {} } }] : []),
      { name: 'step', selector: { select: { mode: 'box', options: [{ value: 'auto', label: 'Like the thermostat' }, { value: 'custom', label: 'Custom' }] } } },
      ...(d.step === 'custom' ? [{ name: 'step_value', selector: { number: { min: 0.1, max: 10, step: 0.1, mode: 'box', unit_of_measurement: '°' } } }] : []),
      { name: 'unit', selector: { select: { mode: 'box', options: [{ value: 'auto', label: 'Like Home Assistant' }, { value: 'C', label: '°C' }, { value: 'F', label: '°F' }] } } },
    ];
    const look = [
      { name: 'theme', selector: { select: { mode: 'dropdown', options: THEME_NAMES.map((v) => ({ value: v, label: THEME_LABELS[v] })) } } },
      { name: 'color_by_mode', selector: { boolean: {} } },
    ];
    const more = [
      { name: 'hours', selector: { number: { min: 1, max: 168, step: 1, mode: 'box', unit_of_measurement: 'h' } } },
      { name: 'show_multiroom', selector: { boolean: {} } },
      { name: 'thermostats', selector: { entity: { multiple: true, filter: [{ domain: 'climate' }] } } },
    ];
    return [
      ...main,
      { type: 'expandable', name: 'g_look', flatten: true, icon: 'mdi:palette', schema: look },
      ...(this.badge ? [] : [{ type: 'expandable', name: 'g_more', flatten: true, icon: 'mdi:chart-bell-curve', schema: more }]),
    ];
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => THERMO_TEXT[s.name] || s.name;
      this._form.computeHelper = (s) => THERMO_TEXT[`h_${s.name}`];
      this._form.addEventListener('value-changed', (e) => this._changed(e.detail.value));
      this.appendChild(this._form);
    }
    const d = { hours: 24, show_multiroom: true, show_fan_speed: true, unit: 'auto', step: 'auto', color_by_mode: true, ...this._config };
    const st = Math.round(+d.step * 10) / 10;
    d.step_value = d.step_value ?? (st > 0 ? st : 0.5);
    d.step = st > 0 || d.step === 'custom' ? 'custom' : 'auto';
    d.theme = paletteOf(d.theme).id;
    const sup = supportedModes(this._hass, d.entity);
    d.modes = Array.isArray(d.modes) && d.modes.length ? d.modes.filter((x) => sup.includes(x)) : sup;
    this._form.hass = this._hass;
    this._form.schema = this._schema(d);
    this._form.data = d;
  }

  _changed(v) {
    const drop = new Set(['source', 'target_entity', 'heat_entity', 'cool_entity', 'fan_entity']);
    const out = { type: this._config.type };
    for (const [k, val] of Object.entries(v)) {
      if (k === 'type' || drop.has(k)) continue;
      if (val === '' || val == null || (Array.isArray(val) && !val.length)) continue;
      if ((k === 'theme' && val === paletteOf().id) || (k === 'color_by_mode' && val === true) || (k === 'show_fan_speed' && val === true) || (k === 'step' && val === 'auto') || (k === 'unit' && val === 'auto') || (k === 'hours' && val === 24) || (k === 'show_multiroom' && val === true)) continue;
      if (k.startsWith('custom_') || k === 'step_value') continue;
      if (k === 'modes') { const sup = supportedModes(this._hass, v.entity); if (sup.every((x) => val.includes(x))) continue; }
      if (k === 'step') { const sv = Math.round(+v.step_value * 10) / 10; if (val === 'custom' && sv > 0) out.step = sv; continue; }
      out[k] = val;
    }
    this._config = out;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: out }, bubbles: true, composed: true }));
  }
}

export { MaestroThermostatEditor };
