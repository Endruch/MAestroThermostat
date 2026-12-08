// MAestro Thermostat: entry module, registers the card, its editor and the badge.
import { MaestroThermostatCard } from './card.js?v=2026.12.0-0f5a7ee4';
import { MaestroThermostatBadge } from './badge.js?v=2026.12.0-0f5a7ee4';
import { MaestroThermostatEditor } from './editor.js?v=2026.12.0-0f5a7ee4';

window.customBadges = window.customBadges || [];
window.customCards = window.customCards || [];
if (!window.customBadges.some((b) => b.type === 'maestro-thermostat-badge')) {
  window.customBadges.push({ type: 'maestro-thermostat-badge', name: 'MAestro Thermostat (badge)', description: 'Tiny pill thermostat. Works with any climate entity.', preview: true });
}
if (!customElements.get('maestro-thermostat-card')) customElements.define('maestro-thermostat-card', MaestroThermostatCard);
if (!customElements.get('maestro-thermostat-editor')) customElements.define('maestro-thermostat-editor', MaestroThermostatEditor);
if (!customElements.get('maestro-thermostat-badge')) customElements.define('maestro-thermostat-badge', MaestroThermostatBadge);
if (!window.customCards.some((c) => c.type === 'maestro-thermostat-card')) {
  window.customCards.push({ type: 'maestro-thermostat-card', name: 'MAestro Thermostat', description: 'Room temperature, target, history graph and modes. Works with any climate entity.', preview: true });
}
