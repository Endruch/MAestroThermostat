import { THEME_NAMES, THEME_LABELS, paletteOf } from '../core/maestro-core.js?v=2026.12.0';
import { isMaestro } from './model.js?v=2026.12.0-0f5a7ee4';

const THERMO_TEXT = {
  entity: 'Climate entity', h_entity_maestro: 'A MAestro thermostat: its relays, temperature sensor and fan are set in the integration (Settings → Devices & services → MAestro Thermostat). The room settings below go straight into the thermostat.',
  room_windows: 'Window / door sensors', h_room_windows: 'The thermostat pauses while one is open, and the card shows its name in the top right corner.',
  room_pause: 'Pause while a window is open', room_delay: 'Pause after the window is open for', h_room_delay: 'A short airing does not stop the thermostat.',
  room_humidity: 'Humidity sensor (optional)', g_room: 'Room (saved in the thermostat)', room_error: 'Only an administrator can change the thermostat\'s room settings.',
  temperature_entity: 'Room temperature sensor', humidity_entity: 'Humidity sensor (optional)',
  window_entities: 'Window / door sensors (optional)', h_window_entities: 'An open one shows its name in the top right corner.',
  modes: 'Modes to show', h_modes: 'Untick a mode to hide it in the card.', show_fan_speed: 'Show the fan choice in the mode panel', h_show_fan_speed: 'The "Fan auto / on" (or speeds) row under the mode buttons.', unit: 'Temperature unit', step: '− / + step', step_value: 'Step size', h_step_value: 'Any value in tenths, for example 0.1, 0.5 or 1.5.', hours: 'Graph period', show_multiroom: 'Other thermostats button', thermostats: 'Thermostats in that list (empty = all)',
  theme: 'Color palette', color_by_mode: 'Color the card by mode (heat, cool, auto, fan, off)',
  g_main: 'Thermostat', g_look: 'Appearance', g_more: 'Graph & other thermostats',
  h_temperature_entity: 'Used for the big number and the graph. For a climate entity it is optional (the thermostat\'s own reading is used).',
};

const MODE_OPTIONS = [['heat', 'Heat'], ['cool', 'Cool'], ['heat_cool', 'Heat / Cool (auto)'], ['fan_only', 'Fan']];

// the fan row exists: fan modes other than the plain on / off the card turns into the Fan mode
function fanChoices(hass, id) {
  const a = hass?.states?.[id]?.attributes;
  if (!a) return true;
  const fans = a.fan_modes || [];
  const virtual = !(a.hvac_modes || []).includes('fan_only') && fans.includes('on');
  return fans.length > 0 && !(virtual && fans.every((f) => ['on', 'off', 'auto'].includes(f)));
}

// the card's mode choices this thermostat really has (fan also when it only has fan on / off)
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
    const own = isMaestro(this._hass, d.entity);
    const room = own && this._room ? [{ type: 'expandable', name: 'g_room', flatten: true, expanded: true, icon: 'mdi:window-open-variant', schema: [
      { name: 'room_windows', selector: { entity: { multiple: true, filter: [{ domain: 'binary_sensor' }] } } },
      ...(d.room_windows?.length ? [{ name: 'room_pause', selector: { boolean: {} } }] : []),
      ...(d.room_windows?.length && d.room_pause ? [{ name: 'room_delay', selector: { duration: {} } }] : []),
      ent('room_humidity', 'sensor', false, { device_class: 'humidity' }),
    ] }] : [];
    const main = [
      ent('entity', 'climate', true),
      ...room,
      ...(own ? [] : [
        ent('temperature_entity', 'sensor', false, { device_class: 'temperature' }),
        ent('humidity_entity', 'sensor', false, { device_class: 'humidity' }),
        { name: 'window_entities', selector: { entity: { multiple: true, filter: [{ domain: 'binary_sensor' }] } } },
      ]),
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
      this._form.computeHelper = (s) => (s.name === 'entity' && isMaestro(this._hass, this._config?.entity) ? THERMO_TEXT.h_entity_maestro : THERMO_TEXT[`h_${s.name}`]);
      this._form.addEventListener('value-changed', (e) => this._changed(e.detail.value));
      this.appendChild(this._form);
    }
    const d = { hours: 24, show_multiroom: true, show_fan_speed: true, unit: 'auto', step: 'auto', color_by_mode: true, ...this._config };
    const st = Math.round(+d.step * 10) / 10;
    d.step_value = d.step_value ?? (st > 0 ? st : 0.5);
    d.step = st > 0 || d.step === 'custom' ? 'custom' : 'auto';
    d.theme = paletteOf(d.theme).id;
    this._loadRoom(d.entity);
    if (this._room) {
      const r = this._room, s = r.window_delay;
      Object.assign(d, { room_windows: r.windows, room_pause: r.window_pause, room_humidity: r.humidity_sensor || undefined,
        room_delay: { hours: Math.floor(s / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 } });
    }
    // nothing chosen = every supported mode is shown: tick them all
    const sup = supportedModes(this._hass, d.entity);
    d.modes = Array.isArray(d.modes) && d.modes.length ? d.modes.filter((x) => sup.includes(x)) : sup;
    this._form.hass = this._hass;
    this._form.schema = this._schema(d);
    this._form.data = d;
  }

  // room settings of a MAestro thermostat live in the integration: read them once per entity
  _loadRoom(id) {
    if (!isMaestro(this._hass, id)) { this._room = null; this._roomId = null; return; }
    if (this._roomId === id) return;
    this._roomId = id;
    this._room = null;
    this._hass.callWS({ type: 'maestro_thermostat/thermostat/room', entity_id: id })
      .then((r) => { if (this._roomId === id) { this._room = r; this._render(); } })
      .catch(() => {});
  }

  // send changed room settings to the thermostat (a short pause, so typing a delay is one write)
  _saveRoom(v) {
    if (!this._room || v.entity !== this._roomId) return;
    const dl = v.room_delay || {};
    const next = { windows: v.room_windows || [], window_pause: v.room_pause !== false, humidity_sensor: v.room_humidity || null,
      window_delay: (+dl.hours || 0) * 3600 + (+dl.minutes || 0) * 60 + (+dl.seconds || 0) };
    const diff = Object.fromEntries(Object.entries(next).filter(([k, x]) => JSON.stringify(x) !== JSON.stringify(this._room[k])));
    if (!Object.keys(diff).length) return;
    Object.assign(this._room, diff);
    this._pending = { ...this._pending, ...diff };
    clearTimeout(this._roomTimer);
    const id = this._roomId;
    this._roomTimer = setTimeout(() => {
      const send = this._pending; this._pending = null;
      this._hass.callWS({ type: 'maestro_thermostat/thermostat/room/set', entity_id: id, ...send })
        .then((r) => { if (this._roomId === id) this._room = r; })
        .catch(() => { this.dispatchEvent(new CustomEvent('hass-notification', { detail: { message: THERMO_TEXT.room_error }, bubbles: true, composed: true })); this._roomId = null; this._render(); });
    }, 700);
  }

  _changed(v) {
    this._saveRoom(v);
    const drop = new Set(['source', 'target_entity', 'heat_entity', 'cool_entity', 'fan_entity', ...(isMaestro(this._hass, v.entity) ? ['temperature_entity', 'humidity_entity', 'window_entities'] : [])]);
    const out = { type: this._config.type };
    for (const [k, val] of Object.entries(v)) {
      if (k === 'type' || drop.has(k)) continue;
      if (val === '' || val == null || (Array.isArray(val) && !val.length)) continue;
      if ((k === 'theme' && val === paletteOf().id) || (k === 'color_by_mode' && val === true) || (k === 'show_fan_speed' && val === true) || (k === 'step' && val === 'auto') || (k === 'unit' && val === 'auto') || (k === 'hours' && val === 24) || (k === 'show_multiroom' && val === true)) continue;
      if (k.startsWith('custom_') || k.startsWith('room_') || k === 'step_value') continue;
      // all supported modes ticked: store nothing, so new modes of the thermostat show up by themselves
      if (k === 'modes') { const sup = supportedModes(this._hass, v.entity); if (sup.every((x) => val.includes(x))) continue; }
      if (k === 'step') { const sv = Math.round(+v.step_value * 10) / 10; if (val === 'custom' && sv > 0) out.step = sv; continue; }
      out[k] = val;
    }
    this._config = out;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: out }, bubbles: true, composed: true }));
  }
}

export { MaestroThermostatEditor };
