import { svg, clamp } from '../core/maestro-core.js?v=2026.12.0';

const T_STYLE = `
ha-card.thermo{min-height:0}
/* the blurred panel ignores the card's clipping in Chrome: give it the card's rounding */
.thermo>.panel{border-radius:var(--ha-card-border-radius,24px)}
.t-content{flex-direction:row;align-items:stretch;padding:16px 0 14px;height:176px;box-sizing:border-box}
.t-left{flex:none;width:var(--t-left,210px);display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;box-sizing:border-box;padding:0 12px}
.t-big{display:flex;align-items:flex-start;justify-content:center;line-height:1;font-weight:700;letter-spacing:-.02em}
.t-num{font-size:64px;font-variant-numeric:tabular-nums;transition:color .3s}
.t-big.moded{color:var(--t-num)}
.t-unit{font-size:26px;font-weight:500;opacity:.85;margin:6px 0 0 4px}
.t-label{font-size:12px;opacity:.6;margin:4px 0 10px;height:15px;text-transform:uppercase;letter-spacing:.08em;transition:color .2s}
.t-label.set{opacity:1;color:var(--t-mode,var(--mmp-accent))}
.t-label.act{opacity:1;color:var(--t-act);font-size:17px;font-weight:600;text-transform:none;letter-spacing:0;line-height:15px}
.t-btns{display:flex;gap:22px;justify-content:center}
.tbtn{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:0;padding:0;cursor:pointer;color:inherit;background:none;transition:background .15s,transform .1s}
.tbtn:hover{background:rgba(var(--mmp-fg-rgb),.12)}
.tbtn:active{transform:scale(.9)}
.tbtn svg{width:26px;height:26px;fill:currentColor}
.t-sep{flex:none;width:1px;background:linear-gradient(transparent,rgba(var(--mmp-fg-rgb),.3) 15%,rgba(var(--mmp-fg-rgb),.3) 85%,transparent)}
.t-right{flex:1;min-width:0;display:flex;flex-direction:column;padding:0 22px}
.t-stats{order:2;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 14px;margin-top:4px;font-size:22px;font-weight:500;opacity:.9;white-space:nowrap}
.t-stat{display:flex;align-items:center;gap:6px;border:0;background:none;color:inherit;font:inherit;padding:2px 10px 2px 2px;border-radius:999px;cursor:pointer;transition:background .15s}
.t-stat:hover{background:rgba(var(--mmp-fg-rgb),.08)}
.t-ico{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;transition:background .15s,box-shadow .15s}
.t-stat svg{width:21px;height:21px;fill:currentColor;opacity:.85}
.t-stat.hum svg{fill:var(--mmp-x-slate);opacity:1}
.t-stat.on .t-ico{background:rgba(var(--mmp-fg-rgb),.16);box-shadow:0 0 0 1.5px rgba(var(--mmp-fg-rgb),.55)}
.t-sdiv{width:1px;height:24px;background:rgba(var(--mmp-fg-rgb),.25)}
.t-edges{display:flex;gap:clamp(3px,1.2cqi,6px);justify-content:center;margin-top:6px}
.t-edge{display:flex;align-items:center;gap:3px;height:26px;padding:0 clamp(5px,1.8cqi,9px) 0 clamp(3px,1.2cqi,6px);border-radius:999px;border:1px solid rgba(var(--mmp-fg-rgb),.18);background:none;color:inherit;
  font:inherit;font-size:clamp(11px,3cqi,13px);font-weight:600;font-variant-numeric:tabular-nums;cursor:pointer;transition:background .15s,border-color .15s}
.t-edge svg{width:clamp(12px,3.4cqi,15px);height:clamp(12px,3.4cqi,15px)}
.t-edge.lo svg{fill:var(--mmp-a-peach)}
.t-edge.hi svg{fill:var(--mmp-a-blue)}
.t-edge.lo.on{border-color:var(--mmp-a-peach);background:color-mix(in srgb,var(--mmp-a-peach) 16%,transparent)}
.t-edge.hi.on{border-color:var(--mmp-a-blue);background:color-mix(in srgb,var(--mmp-a-blue) 16%,transparent)}
.t-big{position:relative}
.t-big::before{content:"";position:absolute;left:50%;top:50%;width:360px;height:360px;transform:translate(-50%,-50%);border-radius:50%;z-index:-1;pointer-events:none;opacity:0;transition:opacity .8s;background:radial-gradient(circle,color-mix(in srgb,var(--t-glow,transparent) 58%,transparent) 0%,color-mix(in srgb,var(--t-glow,transparent) 26%,transparent) 34%,transparent 68%)}
.run-heat .t-big::before,.run-cool .t-big::before{opacity:1}
.run-heat .t-big.moded,.run-cool .t-big.moded{color:var(--mmp-fg)}
.range .t-num{font-size:min(48px,9cqi)}
.range .t-unit{font-size:min(20px,3.8cqi)}
.range .t-label{margin:2px 0 4px}
.range .tbtn{width:36px;height:36px}
.t-winbar{position:absolute;z-index:6;top:14px;height:34px;display:flex;align-items:center;box-sizing:border-box}
.t-winbox{flex:0 1 auto;max-width:100%;overflow:hidden;padding:3px 10px;border-radius:999px;border:1px solid color-mix(in srgb,var(--mmp-a-sand) 55%,transparent);
  background:color-mix(in srgb,var(--mmp-a-sand) 14%,transparent);color:var(--mmp-a-sand);font-size:12px;font-weight:600;line-height:16px;box-sizing:border-box}
.t-winbar.scroll .t-winbox{flex:1 1 auto;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8px,#000 calc(100% - 8px),transparent);mask-image:linear-gradient(90deg,transparent,#000 8px,#000 calc(100% - 8px),transparent)}
.t-win{display:inline-flex;white-space:nowrap}
.t-win>span{flex:none}
.t-winbar.scroll .t-win>span{padding-right:28px}
.t-winbar.scroll .t-win{animation:t-marquee var(--t-dur,8s) linear infinite}
@keyframes t-marquee{to{transform:translateX(-50%)}}
.panel.open~.t-winbar{opacity:0;pointer-events:none}
.t-graph{order:1;position:relative;flex:1;min-height:0;margin-top:34px}
.t-graph canvas{position:absolute;inset:0;width:100%;height:100%}
.t-empty{position:absolute;inset:0;display:grid;place-items:center;font-size:12px;opacity:.5}
.t-tr{position:absolute;z-index:6;top:14px;right:18px;display:flex;align-items:center;gap:2px}
.t-tr .divider{margin:0 6px}
.t-tr .power{position:static}
.t-power.on,.theme-light .t-power.on{color:var(--t-mode);filter:drop-shadow(0 0 6px var(--t-mode))}
.panel.open~.t-tr{opacity:0;pointer-events:none}
.off .t-tr #roomsBtn,.off .t-tr .divider{filter:blur(6px);opacity:.4;pointer-events:none}
.t-offtemp{position:absolute;inset:0;z-index:4;display:none;align-items:center;justify-content:center;pointer-events:none}
.off .t-offtemp{display:flex;flex-direction:column}
.t-offlbl{font-size:12px;opacity:.6;text-transform:uppercase;letter-spacing:.08em;margin-top:2px}
.t-offlbl:empty{display:none}
.off .t-offtemp .t-num{text-shadow:0 2px 14px rgba(var(--mmp-shadow-rgb),.35)}
.modes{flex:1;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:12px 16px;min-width:0}
.mode-row{display:flex;flex-wrap:nowrap;gap:8px;justify-content:center}
.mode{flex:1 1 0;min-width:0;max-width:92px;display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 4px;border-radius:14px;border:1px solid rgba(var(--mmp-fg-rgb),.15);
  background:rgba(var(--mmp-fg-rgb),.06);color:inherit;font:inherit;font-size:12px;line-height:1.2;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:background .15s,border-color .15s}
.mode svg{flex:none;width:24px;height:24px;fill:var(--c)}
.mode:hover{background:rgba(var(--mmp-fg-rgb),.12)}
.mode.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 22%,transparent)}
.fan-row{display:flex;gap:6px;justify-content:center;flex-wrap:nowrap;font-size:12px;align-items:center;min-width:0}
.fan-row span{opacity:.6;margin-right:2px}
.fan-row .tab{padding:4px 11px;font-size:12px}
.troom{display:flex;align-items:center;gap:8px;padding:4px 12px 4px 10px;min-height:42px}
.tmodes+.troom,.troom+.tmodes+.troom{border-top:1px solid rgba(var(--mmp-fg-rgb),.07)}
.troom .tn{flex:1;min-width:0;font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.troom .tc{font-size:13px;opacity:.7;width:52px;text-align:right;font-variant-numeric:tabular-nums}
.troom .tt{font-size:15px;font-weight:600;width:56px;text-align:center;font-variant-numeric:tabular-nums}
.troom .btn.xs.mini{background:rgba(var(--mmp-fg-rgb),.08)}
.troom .tpw.on{color:var(--c);filter:drop-shadow(0 0 4px var(--c))}
.tmodes{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;padding:0 12px 8px 10px}
.tmode{display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;border:1px solid rgba(var(--mmp-fg-rgb),.16);background:rgba(var(--mmp-fg-rgb),.06);color:inherit;font:inherit;font-size:12px;cursor:pointer}
.tmode svg{width:14px;height:14px;fill:var(--c)}
.tmode.on{border-color:var(--c);background:var(--cb)}
.troom.off .tn,.troom.off .tt,.troom.off .tc{opacity:.4}
.troom.off .mini{opacity:.3;pointer-events:none}
@container (max-width:560px){
  .t-left{width:clamp(118px,36cqi,210px);padding:0 8px}
  .t-num{font-size:clamp(36px,11.4cqi,64px)}
  .t-unit{font-size:clamp(15px,4.6cqi,26px);margin-top:4px}
  .t-label{font-size:clamp(10px,2.6cqi,12px)}
  .t-btns{gap:clamp(8px,4cqi,22px)}
  .tbtn{width:clamp(32px,9cqi,44px);height:clamp(32px,9cqi,44px)}
  .tbtn svg{width:clamp(20px,5.4cqi,26px);height:clamp(20px,5.4cqi,26px)}
  .t-right{padding:0 clamp(10px,3.4cqi,22px)}
  .t-stats{font-size:clamp(13px,3.6cqi,22px);gap:4px 8px}
  .t-stat{gap:4px;padding-right:6px}
  .t-ico{width:clamp(22px,6.4cqi,32px);height:clamp(22px,6.4cqi,32px)}
  .t-stat svg{width:clamp(15px,4cqi,21px);height:clamp(15px,4cqi,21px)}
  .modes{padding:10px 10px;gap:8px}
  .mode-row{gap:clamp(4px,1.4cqi,8px)}
  .mode{font-size:clamp(10px,2.4cqi,12px);padding:8px 2px}
  .mode svg{width:clamp(18px,5cqi,24px);height:clamp(18px,5cqi,24px)}
  .fan-row{gap:4px}
  .fan-row .tab{padding:3px clamp(6px,1.8cqi,11px);font-size:clamp(10px,2.4cqi,12px)}
}
`;

const T_BADGE_STYLE = `
:host{display:inline-block}
.b{position:relative;display:flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 6px;box-sizing:border-box;border-radius:18px;cursor:pointer;
  color:var(--mmp-fg);background:var(--mmp-bg);border:1px solid rgba(var(--mmp-fg-rgb),.18);font-family:var(--ha-font-family-body,inherit);user-select:none}
.ic{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:rgba(var(--mmp-fg-rgb),.12)}
.ic svg{width:16px;height:16px;fill:var(--c)}
.cur{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums}
.tg{font-size:12px;opacity:.65;font-variant-numeric:tabular-nums}
.off .cur,.off .tg{opacity:.55}
`;

export { T_STYLE, T_BADGE_STYLE };
