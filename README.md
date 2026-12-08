<p align="center"><img src="docs/images/logo.png" width="140" alt="MAestro Thermostat"></p>

<h1 align="center">MAestro Thermostat</h1>

<p align="center"><b>A universal climate card.</b></p>

**A universal climate card.**

Works with any `climate` entity — from Nest and Ecobee to air conditioners — or can be built from separate sensors and relays. Temperature and humidity history, device modes and quick access to the thermostats in other rooms. Supports °C and °F.

![MAestro Thermostat](docs/images/thermostat.png)

## Installation

1. HACS → ⋮ → **Custom repositories** → add `https://github.com/Endruch/MAestroThermostat`, category **Integration**.
2. Find **MAestro Thermostat** in HACS and install it.
3. Restart Home Assistant.
4. **Settings → Devices & services → Add integration → MAestro Thermostat.**

The card then appears in the card picker of any dashboard. No resources need to be added manually.

## Requirements

| Card | What it needs |
|---|---|
| **Thermostat** | A `climate` entity: Nest, Ecobee, an AC, or `generic_thermostat` for your own sensor and relay. |

## Support the project

If you enjoy MAestro Thermostat, you can support its development — it helps the project grow and new cards to appear.

<a href="https://buymeacoffee.com/migli"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
