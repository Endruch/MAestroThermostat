import { MODE_HUE, paletteOf, resolveTheme, modeTheme } from '../core/maestro-core.js?v=2026.12.0';

const byMode = (c) => c.color_by_mode !== false;

const themeFor = (c, mode) => {
  const key = `${paletteOf(c.theme).id}|${byMode(c) ? MODE_HUE[mode] || 'grey' : ''}`;
  return { key, th: () => (byMode(c) ? modeTheme(c, MODE_HUE[mode] ? mode : 'off') : resolveTheme(c)) };
};

// a thermostat made by the MAestro integration: sensors and windows come from its settings
const isMaestro = (hass, id) => hass?.entities?.[id]?.platform === 'maestro_thermostat' || hass?.states?.[id]?.attributes?.heat_target !== undefined;

const isF = (u) => /F/i.test(u || '');

const convT = (v, from, to) => (v == null || Number.isNaN(+v) || isF(from) === isF(to) ? v : isF(to) ? +v * 9 / 5 + 32 : (+v - 32) * 5 / 9);

const haUnit = (hass) => hass?.config?.unit_system?.temperature || '°C';

const dispUnit = (hass, c) => (c.unit === 'C' ? '°C' : c.unit === 'F' ? '°F' : haUnit(hass));

// Home Assistant shows climate temperatures in whole °F (tenths in °C) unless the thermostat steps finer:
// display value -> the value Home Assistant will actually keep and show back
const toHa = (hass, c, v) => {
  if (v == null) return v;
  const h = convT(v, dispUnit(hass, c), haUnit(hass));
  const st = +hass?.states?.[c.entity]?.attributes?.target_temp_step;
  return isF(haUnit(hass)) && !(st > 0 && st < 1) ? Math.round(h) : Math.round(h * 10) / 10;
};
const fromHa = (hass, c, v) => (v == null ? v : Math.round(convT(v, haUnit(hass), dispUnit(hass, c)) * 10) / 10);

// a refused service call (device offline, eco …): Home Assistant already shows its toast, just don't leave it unhandled
const quietErr = () => {};

function thermoModel(hass, c) {
  const m = thermoModelRaw(hass, c);
  const from = m.targetUnit || haUnit(hass), to = dispUnit(hass, c);
  const cv = (v) => (v == null ? v : Math.round(convT(v, from, to) * 10) / 10);
  const tg = {};
  for (const k of Object.keys(m.target || {})) tg[k] = cv(m.target[k]);
  const conv = isF(from) !== isF(to);
  return { ...m, cur: m.curRaw != null ? Math.round(convT(m.curRaw, m.curUnit || from, to) * 10) / 10 : null, target: tg, own: { heat: cv(m.own.heat), cool: cv(m.own.cool) },
    min: cv(m.min), max: cv(m.max), step: +c.step > 0 ? +c.step : conv ? (isF(to) ? 1 : 0.5) : m.step, unit: to };
}

function thermoModelRaw(hass, c) {
  const S = (id) => (id ? hass?.states?.[id] : undefined);
  const winIds = [...(Array.isArray(c.window_entities) ? c.window_entities : []), ...(c.window_entity ? [c.window_entity] : [])];
  const openWins = winIds.filter((id) => ['on', 'open', 'opening', 'true'].includes(String(S(id)?.state))).map((id) => S(id)?.attributes.friendly_name || id);
  // a MAestro thermostat watches its own windows (set in the integration): use its list
  const own = S(c.entity)?.attributes?.open_windows;
  const windowOpen = openWins.length ? openWins : (!winIds.length && Array.isArray(own) && own.length ? own : null);
  const num = (id) => { const v = parseFloat(S(id)?.state); return Number.isNaN(v) ? null : v; };
  const unit = haUnit(hass);
  const allowed = Array.isArray(c.modes) && c.modes.length ? c.modes : null;
  const keep = (m) => m !== 'dry' && (m === 'off' || !allowed || allowed.includes(m) || (m === 'auto' && allowed.includes('heat_cool')));
  const st = S(c.entity);
  if (!st) return { ok: false, unit, modes: [], target: {}, own: {}, fanModes: [] };
  const a = st.attributes;
  const sensorCur = c.temperature_entity ? num(c.temperature_entity) : null;
  const cur = sensorCur ?? a.current_temperature;
  const curUnit = sensorCur != null ? S(c.temperature_entity)?.attributes.unit_of_measurement : unit;
  const hum = (c.humidity_entity && num(c.humidity_entity)) ?? a.current_humidity ?? null;
  const target = a.temperature != null ? { t: +a.temperature }
    : (a.target_temp_low != null || a.target_temp_high != null) ? { low: +a.target_temp_low, high: +a.target_temp_high } : {};
  const vf = virtualFan(a);
  const modes = [...(a.hvac_modes || ['off', 'heat', 'cool']), ...(vf ? ['fan_only'] : [])].filter(keep);
  const mode = vf && st.state === 'off' && a.fan_mode === 'on' ? 'fan_only' : st.state;
  const fanModes = vf && (a.fan_modes || []).every((f) => FAN_ONLY_SPEEDS.includes(f)) ? [] : (a.fan_modes || []);
  return {
    ok: true, name: c.name || a.friendly_name, mode, modes,
    curRaw: cur, curUnit, hum, target, step: +a.target_temp_step || (unit.includes('F') ? 1 : 0.5), min: a.min_temp ?? 5, max: a.max_temp ?? 35,
    action: mode === 'fan_only' && a.hvac_action === 'off' ? 'fan' : a.hvac_action, fanModes, fanMode: a.fan_mode, unit, windowOpen,
    preset: a.preset_mode && a.preset_mode !== 'none' ? a.preset_mode : null, virtualFan: vf,
    // thermostats that keep their own heat and cool targets (MAestro thermostat) expose them
    own: { heat: a.heat_target ?? null, cool: a.cool_target ?? null },
  };
}

const FAN_ONLY_SPEEDS = ['on', 'off', 'auto'];

function virtualFan(a) {
  const modes = a.hvac_modes || [];
  const fans = a.fan_modes || [];
  return !modes.includes('fan_only') && fans.includes('on');
}

function thermoSetMode(hass, c, mode) {
  const st = hass.states[c.entity];
  const a = st?.attributes || {};
  if (virtualFan(a)) return fanModeSwitch(hass, c.entity, st, mode);
  return hass.callService('climate', 'set_hvac_mode', { entity_id: c.entity, hvac_mode: mode });
}

async function fanModeSwitch(hass, entity, st, mode) {
  const a = st.attributes;
  const fanOff = (a.fan_modes || []).includes('auto') ? 'auto' : 'off';
  const via = ['cool', 'heat_cool', 'heat'].find((m) => (a.hvac_modes || []).includes(m)) || 'heat';
  const hvac = (m) => hass.callService('climate', 'set_hvac_mode', { entity_id: entity, hvac_mode: m });
  const fan = (f) => hass.callService('climate', 'set_fan_mode', { entity_id: entity, fan_mode: f });
  const fanOn = st.state === 'off' && a.fan_mode === 'on';
  if (mode === 'fan_only') {
    if (st.state === 'off') await hvac(via);
    await fan('on');
    await hvac('off');
    return;
  }
  if (mode === 'off') {
    if (fanOn) { await hvac(via); await fan(fanOff); }
    await hvac('off');
    return;
  }
  await hvac(mode);
  if (a.fan_mode === 'on') await fan(fanOff);
}

function thermoSetTarget(hass, c, tgDisp) {
  const tg = {};
  for (const k of Object.keys(tgDisp)) tg[k] = toHa(hass, c, tgDisp[k]);
  return hass.callService('climate', 'set_temperature', tg.t != null
    ? { entity_id: c.entity, temperature: tg.t }
    : { entity_id: c.entity, target_temp_low: tg.low, target_temp_high: tg.high });
}

const fmtT = (v) => (v == null || Number.isNaN(+v) ? '--' : (Math.round(+v * 10) / 10).toFixed(1));

const targetText = (tg) => (tg.t != null ? fmtT(tg.t) : tg.low != null || tg.high != null ? `${fmtT(tg.low)}–${fmtT(tg.high)}` : '--');

export { isMaestro, themeFor, convT, haUnit, dispUnit, toHa, fromHa, quietErr, thermoModel, thermoSetMode, thermoSetTarget, fmtT, targetText };
