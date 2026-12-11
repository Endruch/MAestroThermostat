<p align="center"><img src="docs/images/logo.png" width="140" alt="MAestro Thermostat"></p>

<h1 align="center">MAestro Thermostat</h1>

<p align="center"><b>Thermostat card and badge for Home Assistant climate entities.</b></p>

![MAestro Thermostat](docs/images/thermostat.png)

Lovelace card for an existing `climate` entity: current temperature, target, HVAC mode, fan mode, temperature and humidity history, open window and door indication, list of other thermostats. A compact badge variant is provided for the dashboard header.

The integration does not create climate entities and does not control sensors or relays. Control of a separate sensor and relay requires a climate integration such as `generic_thermostat`.

## Installation

### Requirements

- Home Assistant 2024.8 or newer
- [HACS](https://hacs.xyz)
- Home Assistant `history` integration for the graph

### Install from HACS

1. Open **HACS → ⋮ → Custom repositories**, add `https://github.com/Endruch/MAestroThermostat`, category **Integration**.
2. Download **MAestro Thermostat**.
3. Restart Home Assistant.
4. **Settings → Devices & services → Add integration → MAestro Thermostat**. The config flow has no fields.
5. Add the card **MAestro Thermostat** or the badge **MAestro Thermostat (badge)** to a dashboard.

The integration registers the frontend resources. Manual resource entries are not required.

## Features

- HVAC modes: `off`, `heat`, `cool`, `heat_cool`, `auto`, `fan_only`. Other modes reported by the entity are not shown.
- Single target or `heat_cool` range with selectable low and high edge.
- Target changes are sent after 700 ms without input.
- Heat and cool targets are stored by the integration per entity and restored on mode change. Not applied while a preset is active.
- Fan mode row for entities with `fan_modes`. Entities with fan mode `on` and without `fan_only` HVAC mode get a `fan_only` mode emulated through fan mode switching.
- Card coloring by HVAC mode and running state glow while heating or cooling.
- External temperature and humidity sensors override the entity readings.
- Open window and door sensors are shown as a scrolling label.
- °C and °F display independent of the Home Assistant unit system.

## Limitations

- Preset and swing modes are not controlled.
- Incomplete `heat_cool` ranges, with only one of `target_temp_low` / `target_temp_high` reported, are not adjustable.
- Target values are quantized to `target_temp_step` of the entity. Without it: 0.1 °C or 1 °F.

## Configuration reference

### Card

```yaml
type: custom:maestro-thermostat-card
entity: climate.living_room
```

| Option | Type | Default | Description |
|---|---|---|---|
| `entity` | entity | **required** | `climate` entity |
| `name` | string | entity name | Display name |
| `temperature_entity` | entity | | Temperature sensor for the main value and graph |
| `humidity_entity` | entity | | Humidity sensor |
| `window_entities` | list | | Window and door `binary_sensor` entities |
| `modes` | list | all supported | Shown modes: `heat`, `cool`, `heat_cool`, `fan_only`. `off` is always shown |
| `show_fan_speed` | boolean | `true` | Fan mode row in the mode panel |
| `step` | number | entity step, else 0.5 °C or 1 °F | − / + step |
| `unit` | string | Home Assistant unit | `C` or `F` |
| `theme` | string | integration setting | Color palette |
| `color_by_mode` | boolean | `true` | Card color follows the HVAC mode |
| `hours` | number | `24` | Graph period in hours, 1 to 168 |
| `show_multiroom` | boolean | `true` | Button for the list of other thermostats |
| `thermostats` | list | all | Thermostats in that list |

### Badge

```yaml
type: custom:maestro-thermostat-badge
entity: climate.living_room
```

The badge accepts the card options. A tap opens the card in a popup.

### Integration options

**Settings → Devices & services → MAestro Thermostat → Configure**: default palette and default list of other thermostats. Card options override integration options.

## Support the project

<a href="https://buymeacoffee.com/migli"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
