const VERSION = '2026.12.0';

const P = {
  play: 'M8,5.14V19.14L19,12.14L8,5.14Z',
  pause: 'M14,19H18V5H14M6,19H10V5H6V19Z',
  next: 'M16,18H18V6H16M6,18L14.5,12L6,6V18Z',
  previous: 'M6,18V6H8V18H6M9.5,12L18,6V18L9.5,12Z',
  shuffle: 'M14.83,13.41L13.42,14.82L16.55,17.95L14.5,20H20V14.5L17.96,16.54L14.83,13.41M14.5,4L16.54,6.04L4,18.59L5.41,20L17.96,7.46L20,9.5V4M10.59,9.17L5.41,4L4,5.41L9.17,10.58L10.59,9.17Z',
  repeat: 'M17,17H7V14L3,18L7,22V19H19V13H17M7,7H17V10L21,6L17,2V5H5V11H7V7Z',
  repeat_one: 'M13,15V9H12L10,10V11H11.5V15M17,17H7V14L3,18L7,22V19H19V13H17M7,7H17V10L21,6L17,2V5H5V11H7V7Z',
  chevron: 'M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z',
  volume: 'M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z',
  mute: 'M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z',
  note: 'M12,3V13.55C11.41,13.21 10.73,13 10,13C7.79,13 6,14.79 6,17C6,19.21 7.79,21 10,21C12.21,21 14,19.21 14,17V7H18V3H12Z',
  link: 'M3.9,12C3.9,10.29 5.29,8.9 7,8.9H11V7H7A5,5 0 0,0 2,12A5,5 0 0,0 7,17H11V15.1H7C5.29,15.1 3.9,13.71 3.9,12M8,13H16V11H8V13M17,7H13V8.9H17C18.71,8.9 20.1,10.29 20.1,12C20.1,13.71 18.71,15.1 17,15.1H13V17H17A5,5 0 0,0 22,12A5,5 0 0,0 17,7Z',
  power: 'M16.56,5.44L15.11,6.89C16.84,7.94 18,9.83 18,12A6,6 0 0,1 12,18A6,6 0 0,1 6,12C6,9.83 7.16,7.94 8.88,6.88L7.44,5.44C5.36,6.88 4,9.28 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12C20,9.28 18.64,6.88 16.56,5.44M13,3H11V13H13',
  info: 'M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z',
  star: 'M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z',
};

const svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PALETTES = {
  night_sage: ['01 Night Sage', true, '#202B29 #2C3935 #E6EEE7 #A7B9AE #AFCEB8 #D0E4C8 #1D3024 #40554A', '#E3B79A #AACCE1 #C4B8DB #A9CFC2 #DCCF9C #A4C6D6 #B5C2B1 #9CA8AC', '#4B4A42 #3E4E51 #444A50 #3E4F4B #494F42 #3D4D4F #414C47 #3B4646', '#E2A57F #84BDE2 #B29DD8 #81C5B0 #D5BB77'],
  velvet_lilac: ['02 Velvet Lilac', true, '#292635 #383247 #EEE8F5 #B9AEC9 #C6B4DE #E0CDEF #30263F #50465F', '#E6B49E #ACCAE5 #C6B5DF #ABCCC6 #DECCA0 #A7C3DA #B8C0B5 #9EA6B0', '#53454C #464A5C #4C455A #464B55 #514B4D #454959 #484851 #434250', '#E3A381 #85BCE5 #B39CDA #82C3B3 #D6BA79'],
  blue_hour: ['03 Blue Hour', true, '#222C38 #303D4C #E7EEF6 #A6B8CB #AECBE4 #D0E2EE #24384B #435970', '#E3B69F #AACCE6 #C4B7E0 #A9CFC6 #DCCFA1 #A4C6DA #B5C2B5 #9CA8B1', '#4C4A4F #404F5E #464B5D #405057 #4B504F #3F4E5C #424D54 #3D4753', '#E2A481 #84BDE5 #B29DDB #81C4B3 #D5BB7A'],
  dusty_rose: ['04 Dusty Rose', true, '#35282D #47353C #F4E9EC #C6ADB7 #DEB4C2 #F0D2D7 #462D37 #634A55', '#E8B49B #AECAE2 #C8B5DC #ADCCC3 #E1CC9D #A9C3D7 #BAC0B2 #A1A6AD', '#5C4745 #504C55 #554754 #4F4C4E #5B4C46 #4F4A52 #52494A #4D4449', '#E5A37F #87BCE3 #B59CD9 #84C3B1 #D7BA78'],
  warm_taupe: ['05 Warm Taupe', true, '#302B27 #403933 #F2ECE3 #BFB2A3 #D7C1A2 #EAD9BC #3B3023 #5D5145', '#E7B598 #AECBDF #C8B6D9 #ADCEC0 #E0CE9A #A8C5D4 #B9C1AF #A0A7AA', '#584940 #4C4E4F #514A4E #4C4F49 #574F40 #4A4D4D #4E4C45 #494644', '#E4A47D #86BCE1 #B49CD7 #83C4AF #D7BA76'],
  milk_sage: ['06 Milk Sage', false, '#E8EEE6 #F6F8F1 #2F4135 #627365 #A9C2A6 #94B590 #293E2B #CBD7C7', '#D4AD96 #A8C4D6 #C0B0D2 #A5C7B7 #D2C591 #A1BECA #B6C3AC #BAC0BC', '#E4E0D4 #DAE5E2 #DFE0E2 #D9E5DC #E3E5D3 #D8E3E0 #DDE5D9 #DEE4DD', '#965C39 #3C7094 #795F99 #3A7662 #836724'],
  lilac_mist: ['07 Lilac Mist', false, '#EEE8F3 #F9F5FC #41354F #796989 #C7B4DA #B6A0CF #3F3052 #DCD0E7', '#D7AC9B #ABC2DB #C3AFD7 #A8C6BC #D5C397 #A4BCCF #BAC2B2 #BDBFC2', '#E9DBE0 #DFE0EE #E5DBED #DFE1E7 #E8E0DF #DEDEEB #E3E0E5 #E3DFE8', '#965A3B #3D6E95 #795D9B #3B7464 #836526'],
  cloud_blue: ['08 Cloud Blue', false, '#E5EDF5 #F3F7FC #30465B #657C92 #B1CCE2 #98BAD6 #294359 #CDDCE9', '#D5AE9C #A9C5DC #C1B1D8 #A6C8BD #D3C697 #A2BED0 #B7C4B2 #BBC1C2', '#E1DFE1 #D8E4F0 #DDE0EF #D7E5E9 #E1E4E0 #D6E3ED #DBE4E6 #DCE3EA', '#965C3C #3D6F96 #795E9B #397564 #816727'],
  peach_veil: ['09 Peach Veil', false, '#F4E8E1 #FCF5EF #553D34 #8A7165 #E3B9A4 #D8A38A #52382B #E8D2C5', '#DAAC96 #AEC3D6 #C6AFD2 #ABC6B7 #D8C491 #A7BDCA #BCC2AC #C0BFBC', '#EEDBD0 #E5E0DF #EADBDE #E4E1D8 #EEE0CF #E3DFDC #E8E0D5 #E9DFD9', '#975A37 #3F6E92 #7B5D98 #3C7461 #836523'],
  rose_milk: ['10 Rose Milk', false, '#F2E5E9 #FCF3F5 #523842 #876A76 #DDB4C4 #CF9FB3 #50313E #E6CDD7', '#D9AC99 #ADC2D9 #C6AFD5 #ABC6BA #D8C394 #A6BCCD #BCC2AF #BFBFC0', '#EDD8D7 #E3DDE5 #E8D9E5 #E2DEDF #ECDED6 #E1DCE3 #E6DDDC #E7DDE0', '#965939 #3E6D92 #7A5C98 #3B7261 #816324'],
  deep_lagoon: ['11 Deep Lagoon', true, '#243337 #304349 #E5F0EF #A5BFBE #A9D0C9 #C8E2DB #203C3B #486168', '#E3B79C #A9CCE3 #C3B8DD #A8CFC4 #DBCF9E #A4C6D7 #B5C3B2 #9CA8AE', '#4E504D #41555D #47505C #415556 #4C554E #40535A #445352 #3E4D51', '#E1A580 #83BDE3 #B5A2DB #81C5B2 #D4BB78'],
  plum_haze: ['12 Plum Haze', true, '#332D3B #463C50 #F0EAF4 #BFAFCB #D0B9D8 #E5D2E9 #3D2D46 #62516E', '#E7B49E #ADCAE5 #C7B5DE #ACCDC5 #DFCD9F #A8C4D9 #B9C0B4 #9FA6B0', '#5B4B51 #4E5060 #544B5F #4E5059 #595051 #4D4E5E #504D56 #4B4855', '#E4A381 #86BCE4 #B8A1DC #83C3B2 #D7BA79'],
  apricot_dusk: ['13 Apricot Dusk', true, '#37302B #4A3E35 #F6EDE3 #C8B6A4 #E2C09B #F0D7B7 #493522 #685647', '#E8B597 #AFCBDE #C9B6D8 #AECEBF #E1CE99 #A9C4D3 #BAC1AE #A1A7A9', '#5E4D43 #515252 #574D51 #51534C #5C5343 #505150 #545048 #4E4A47', '#E5A47D #87BCE1 #B9A1D8 #84C4AF #D8BA75'],
  pistachio_cream: ['14 Pistachio Cream', false, '#EDF0E2 #F8FAF0 #3D4630 #727D60 #C4CEA5 #AFBF8B #37452A #D8DEC6', '#D7AE96 #ABC5D6 #C3B1D2 #A8C9B7 #D5C691 #A4BFCA #B9C4AC #BDC1BC', '#E8E1D1 #DEE7DF #E4E2DE #DEE7D9 #E8E7D0 #DDE5DD #E2E6D6 #E2E6DA', '#9A5E39 #3E7094 #7B6099 #3A7762 #856824'],
  pearl_linen: ['15 Pearl Linen', false, '#ECEAE5 #F9F7F2 #42433E #76796E #C1CBC4 #A8B9AF #33463B #D5D9D0', '#D7AE99 #ABC5D9 #C3B1D5 #A8C8BA #D5C694 #A3BECD #B9C4AF #BDC1C0', '#E7DDD4 #DEE2E2 #E3DDE1 #DDE3DC #E7E2D3 #DCE0E0 #E1E2D9 #E2E1DD', '#965B39 #3D6E92 #795E9A #397461 #816625'],
};

const ROLES = ['bg', 'panel', 'text', 'text2', 'accent', 'hover', 'onAccent', 'border'];
const HUES = ['peach', 'blue', 'lavender', 'mint', 'sand', 'slate', 'sage', 'grey'];
const DEFAULT_THEME = 'pearl_linen';

const hexRgb = (h) => { const n = parseInt(String(h).slice(1), 16); return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`; };

const PAL = {};
for (const [id, [label, dark, base, hues, soft, active]] of Object.entries(PALETTES)) {
  const b = base.split(' '), x = hues.split(' '), sf = soft.split(' '), ac = active.split(' ');
  const p = { id, label, dark, x: {}, soft: {}, active: {} };
  ROLES.forEach((r, i) => { p[r] = b[i]; });
  HUES.forEach((h, i) => { p.x[h] = x[i]; p.soft[h] = sf[i]; p.active[h] = ac[i] || x[i]; });
  PAL[id] = p;
}

const THEME_NAMES = Object.keys(PAL);
const THEME_LABELS = Object.fromEntries(THEME_NAMES.map((id) => [id, PAL[id].label]));

const paletteOf = (name) => PAL[name] || PAL[DEFAULT_THEME];

const MODE_HUE = { heat: 'peach', cool: 'blue', heat_cool: 'lavender', auto: 'lavender', fan_only: 'mint', off: 'grey' };

function paletteVars(p) {
  const v = {
    'bg': p.bg, 'card-bg': p.bg, 'panel-solid': p.panel, 'panel-rgb': hexRgb(p.panel), 'panel': `rgba(${hexRgb(p.panel)},.94)`,
    'fg-rgb': hexRgb(p.text), 'fg': p.text, 'fg2': p.text2, 'fg2-rgb': hexRgb(p.text2),
    'accent-rgb': hexRgb(p.accent), 'accent': p.accent, 'hover': p.hover, 'hover-rgb': hexRgb(p.hover), 'on-accent': p.onAccent,
    'border': p.border, 'border-rgb': hexRgb(p.border), 'shade-rgb': hexRgb(p.bg), 'shadow-rgb': hexRgb(p.dark ? p.onAccent : p.text),
    'light': p.dark ? p.text : p.panel, 'light-rgb': hexRgb(p.dark ? p.text : p.panel),
    'on': p.x.mint, 'on-rgb': hexRgb(p.x.mint), 'warn': p.x.sand, 'warn-rgb': hexRgb(p.x.sand), 'bad': p.x.peach, 'bad-rgb': hexRgb(p.x.peach),
  };
  for (const h of HUES) { v[`x-${h}`] = p.x[h]; v[`x-${h}-rgb`] = hexRgb(p.x[h]); v[`s-${h}`] = p.soft[h]; v[`a-${h}`] = p.active[h]; }
  return Object.entries(v).map(([k, val]) => `--mmp-${k}:${val};`).join('');
}

const DEFAULT_VARS = paletteVars(PAL[DEFAULT_THEME]);

function resolveTheme(c) {
  const p = paletteOf(c.theme);
  const top = c.shade_top ?? (p.dark ? 0.25 : 0.3), bottom = c.shade_bottom ?? 0.6;
  const vars = paletteVars(p) + `--mmp-shade-top:${Number(top)};--mmp-shade-bottom:${Number(bottom)};`;
  return {
    name: p.id, p, dark: p.dark, cls: `theme-${p.id} ${p.dark ? 'theme-dark' : 'theme-light'}`, vars,
    art: c.artwork ?? true, fg: hexRgb(p.text), accent: hexRgb(p.accent), top, bottom,
  };
}

function modeTheme(c, mode) {
  const p = paletteOf(c.theme);
  const hue = MODE_HUE[mode] || 'grey';
  const m = { ...p, bg: p.soft[hue], panel: p.soft[hue], accent: p.x[hue], hover: p.x[hue], border: p.x[hue] };
  const th = resolveTheme(c);
  return { ...th, vars: paletteVars(m) + `--mmp-shade-top:${th.top};--mmp-shade-bottom:${th.bottom};`, accent: hexRgb(p.x[hue]) };
}

function paletteLook(name, on) {
  const p = paletteOf(name);
  return on
    ? { bg: p.accent, fg: hexRgb(p.onAccent), glow: hexRgb(p.hover), p }
    : { bg: p.bg, fg: hexRgb(p.text), glow: hexRgb(p.border), p };
}

const STYLE_BASE = `
:host{${DEFAULT_VARS}--mmp-art:1}
:host{display:block}
ha-card{position:relative;display:block;overflow:hidden;isolation:isolate;container-type:inline-size;
  border-radius:var(--ha-card-border-radius,24px);border:1px solid rgba(var(--mmp-fg-rgb),.22);
  color:var(--mmp-fg);background:var(--mmp-card-bg);min-height:212px;box-shadow:0 10px 40px rgba(var(--mmp-shadow-rgb),.25);
  user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.bg{position:absolute;inset:calc(var(--mmp-blur) * -2 - 2px);z-index:-2;
  background:var(--mmp-bg) center/cover no-repeat;
  filter:blur(var(--mmp-blur)) saturate(1.1);transition:background-image .6s}
.shade{position:absolute;inset:0;z-index:-1;
  background:linear-gradient(180deg,rgba(var(--mmp-shade-rgb),var(--mmp-shade-top)) 0%,rgba(var(--mmp-shade-rgb),var(--mmp-shade-bottom)) 100%)}
.content{position:relative;padding:14px 18px 10px;display:flex;flex-direction:column}
.divider{width:1px;height:22px;background:rgba(var(--mmp-fg-rgb),.35);margin:0 6px}
.btn{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:0;padding:0;flex:none;
  background:none;color:inherit;cursor:pointer;transition:background .15s,opacity .15s,transform .1s;position:relative}
.btn:hover{background:rgba(var(--mmp-fg-rgb),.12)}
.btn:active{transform:scale(.92)}
.btn svg{width:24px;height:24px;fill:currentColor}
.btn img{width:24px;height:24px;object-fit:contain}
.btn.sm{width:34px;height:34px}
.btn.sm svg,.btn.sm img{width:20px;height:20px}
.btn.xs{width:28px;height:28px}
.btn.xs svg,.btn.xs img{width:17px;height:17px}
.rail{position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;border-radius:2px;background:rgba(var(--mmp-fg-rgb),.28);overflow:hidden}
.fill{position:absolute;left:0;top:0;bottom:0;width:0;background:var(--mmp-accent);border-radius:2px}
.knob{position:absolute;top:50%;left:0;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;
  background:var(--mmp-accent);box-shadow:0 1px 4px rgba(var(--mmp-shadow-rgb),.35);transition:transform .15s}
.panel.open~.power{opacity:0;pointer-events:none}
.power{position:absolute;z-index:6;top:14px;right:18px;color:rgba(var(--mmp-fg-rgb),.9)}
.power.on{color:var(--mmp-on);filter:drop-shadow(0 0 6px rgba(var(--mmp-on-rgb),.75))}
.power.pending{animation:pw-pulse 1s ease-in-out infinite}
@keyframes pw-pulse{50%{opacity:.35}}
.content{transition:filter .4s,opacity .4s}
.off .content{filter:blur(7px) saturate(.6);opacity:.5;pointer-events:none}
ha-card.off.theme-dark{--mmp-card-bg:var(--mmp-panel-solid);--mmp-shade-rgb:var(--mmp-panel-rgb)}
ha-card.off.theme-dark .bg{background:var(--mmp-panel-solid)!important;opacity:1}
.off .power:not(.on){background:rgba(var(--mmp-fg-rgb),.14);box-shadow:0 0 0 1px rgba(var(--mmp-fg-rgb),.25),0 4px 16px rgba(var(--mmp-shadow-rgb),.35)}
[hidden]{display:none!important}
ha-card.theme-light{box-shadow:0 10px 30px rgba(var(--mmp-shadow-rgb),.12)}
.theme-light #roomsBtn.playing,.theme-light .power.on,.theme-light .rpower.on{filter:none}
.panel{position:absolute;inset:0;z-index:5;display:flex;
  background:var(--mmp-panel);backdrop-filter:blur(22px) saturate(1.3);-webkit-backdrop-filter:blur(22px) saturate(1.3);
  opacity:0;pointer-events:none;transform:translateY(8px);transition:opacity .2s,transform .2s}
.panel.open{opacity:1;pointer-events:auto;transform:none}
.col{flex:1;display:flex;flex-direction:column;min-width:0}
.tab{flex:none;padding:5px 12px;border-radius:999px;border:1px solid rgba(var(--mmp-fg-rgb),.2);background:none;color:inherit;font:inherit;font-size:13px;cursor:pointer;opacity:.8}
.tab.on{background:var(--mmp-accent);color:var(--mmp-on-accent);opacity:1;border-color:var(--mmp-fg)}
.list{flex:1;overflow-y:auto;padding:0 8px 8px;scrollbar-width:thin;scrollbar-color:rgba(var(--mmp-fg-rgb),.3) transparent}
.msg{padding:20px;text-align:center;opacity:.75;font-size:13px}
.rooms{padding-top:6px}
#roomsBtn.playing{color:var(--mmp-on);filter:drop-shadow(0 0 5px rgba(var(--mmp-on-rgb),.7))}
`;

const STYLE_MQ = `
@container (max-width:300px){
  .power{width:30px;height:30px;top:16px}
  .divider{margin:0 3px}
}
@container (max-width:340px){
  .content{padding-left:14px;padding-right:12px}
  .power{right:12px}
}
`;

const STYLE = STYLE_BASE + STYLE_MQ;

function ensurePopupStyle() {
  if (document.getElementById('mmp-popup-style')) return;
  const st = document.createElement('style');
  st.id = 'mmp-popup-style';
  st.textContent = `
    .mmp-popup{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;
      background:var(--mmp-scrim);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:mmp-fade .2s ease}
    .mmp-popup.closing{animation:mmp-fade .18s ease reverse forwards}
    .mmp-sheet{width:min(560px,100%);max-height:100%;overflow:auto;border-radius:24px;animation:mmp-up .25s cubic-bezier(.2,.8,.2,1)}
    .mmp-popup.closing .mmp-sheet{animation:mmp-up .18s ease reverse forwards}
    @keyframes mmp-fade{from{opacity:0}}
    @keyframes mmp-up{from{transform:translateY(24px) scale(.98);opacity:0}}
    @media (max-width:600px){.mmp-popup{align-items:flex-end}}`;
  document.head.appendChild(st);

}

function openPopup(host, tag, config) {
  if (host._popup) return;
  ensurePopupStyle();
  const wrap = document.createElement('div');
  wrap.className = 'mmp-popup';
  wrap.style.setProperty('--mmp-scrim', `rgba(${resolveTheme(config).vars.match(/--mmp-shadow-rgb:([^;]+)/)[1]},.45)`);
  const sheet = document.createElement('div');
  sheet.className = 'mmp-sheet';
  const card = document.createElement(tag);
  card.setConfig({ ...config, type: `custom:${tag}` });
  card.hass = host._hass;
  sheet.appendChild(card);
  wrap.appendChild(sheet);
  const close = () => {
    if (host._popup?.wrap !== wrap) return;
    document.removeEventListener('keydown', onKey);
    wrap.classList.add('closing');
    setTimeout(() => wrap.remove(), 180);
    host._popup = null;
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(wrap);
  host._popup = { wrap, card, close };
}

const withAlpha = (c, a) => {
  const hex = /^#([0-9a-f]{6})$/i.exec(c);
  if (hex) { const n = parseInt(hex[1], 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (m) return `rgba(${m[1].split(',').slice(0, 3).join(',')},${a})`;
  return c;
};

const SETTINGS = { p: null, subs: new Set() };

function loadSettings(hass, owner) {
  if (!hass?.config?.components?.includes('maestro_thermostat')) return Promise.resolve(null);
  if (owner && typeof WeakRef === 'function') SETTINGS.subs.add(new WeakRef(owner));
  if (!SETTINGS.p) {
    SETTINGS.p = new Promise((resolve) => {
      let first = true;
      const once = () => hass.callWS({ type: 'maestro_thermostat/settings' }).then((r) => resolve(r?.options || {})).catch(() => resolve(null));
      const sub = hass.connection?.subscribeMessage?.((r) => {
        const v = r?.options || {};
        if (first) { first = false; resolve(v); return; }
        SETTINGS.p = Promise.resolve(v);
        for (const ref of SETTINGS.subs) {
          const card = ref.deref();
          if (!card) { SETTINGS.subs.delete(ref); continue; }
          try { card._settingsChanged?.(v); } catch (_) { }
        }
      }, { type: 'maestro_thermostat/settings/subscribe' });
      if (sub) sub.catch(once); else once();
    });
  }
  return SETTINGS.p;
}

function withSettings(raw, s, kind) {
  if (!s) return raw;
  const c = { ...raw };
  if (kind === 'thermostat') {
    if (c.theme === undefined && s.thermostat_theme) c.theme = s.thermostat_theme;
    if (!c.thermostats?.length && s.thermostats?.length) c.thermostats = s.thermostats;
  }
  return c;
}

console.info(`%c MAESTRO %c v${VERSION} `, `color:${PAL[DEFAULT_THEME].onAccent};background:${PAL[DEFAULT_THEME].accent};font-weight:700`, `color:${PAL[DEFAULT_THEME].text};background:${PAL[DEFAULT_THEME].bg}`);

export { VERSION, P, svg, clamp, esc, STYLE, STYLE_BASE, STYLE_MQ, DEFAULT_VARS, PAL, HUES, MODE_HUE, DEFAULT_THEME, THEME_NAMES, THEME_LABELS, hexRgb, paletteOf, paletteVars, resolveTheme, modeTheme, paletteLook, ensurePopupStyle, openPopup, withAlpha, loadSettings, withSettings };
