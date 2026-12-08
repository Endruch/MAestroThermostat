from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import selector

from .const import DOMAIN

THEMES = [
    "night_sage",
    "velvet_lilac",
    "blue_hour",
    "dusty_rose",
    "warm_taupe",
    "milk_sage",
    "lilac_mist",
    "cloud_blue",
    "peach_veil",
    "rose_milk",
    "deep_lagoon",
    "plum_haze",
    "apricot_dusk",
    "pistachio_cream",
    "pearl_linen",
]
DEFAULT_THEME = "pearl_linen"


UNAVAILABLE = ("unavailable", "unknown")
LEGACY_DOMAIN = "maestro_cards"
LEGACY_KEYS = ("thermostat_theme", "thermostats")


def _legacy(hass: HomeAssistant) -> dict[str, Any]:
    old = hass.config_entries.async_entries(LEGACY_DOMAIN)
    o = old[0].options if old else {}
    return {k: o[k] for k in LEGACY_KEYS if k in o}


def _theme(value: Any) -> str:
    return value if value in THEMES else DEFAULT_THEME


def _name(hass: HomeAssistant, entity_id: str, fallback: str | None = None) -> str:
    state = hass.states.get(entity_id)
    return (state.attributes.get("friendly_name") if state else None) or fallback or entity_id


def _available(hass: HomeAssistant, entity_id: str) -> bool:
    state = hass.states.get(entity_id)
    return state is not None and state.state not in UNAVAILABLE


def thermostats(hass: HomeAssistant) -> list[str]:
    return sorted(
        (s.entity_id for s in hass.states.async_all("climate")),
        key=lambda eid: (not _available(hass, eid), _name(hass, eid).lower()),
    )


def _options(hass: HomeAssistant, items: list[tuple[str, str]]) -> list[selector.SelectOptionDict]:
    return [
        selector.SelectOptionDict(value=eid, label=name if _available(hass, eid) else f"{name} (unavailable)")
        for eid, name in items
    ]


class MAestroThermostatConfigFlow(ConfigFlow, domain=DOMAIN):

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(title="MAestro Thermostat", data={}, options=_legacy(self.hass))
        return self.async_show_form(step_id="user")

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return MAestroThermostatOptionsFlow()


class MAestroThermostatOptionsFlow(OptionsFlow):

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(data={**self.config_entry.options, **user_input})
        o = self.config_entry.options
        climates = [(eid, _name(self.hass, eid)) for eid in thermostats(self.hass)]
        found_t = [eid for eid, _ in climates]
        default_t = [e for e in o.get("thermostats", []) if e in found_t] or [e for e in found_t if _available(self.hass, e)]
        schema = vol.Schema(
            {
                vol.Optional("thermostat_theme", default=_theme(o.get("thermostat_theme"))): selector.SelectSelector(
                    selector.SelectSelectorConfig(options=THEMES, translation_key="theme", mode=selector.SelectSelectorMode.DROPDOWN)
                ),
                vol.Optional("thermostats", default=default_t): selector.SelectSelector(
                    selector.SelectSelectorConfig(options=_options(self.hass, climates), multiple=True, mode=selector.SelectSelectorMode.LIST)
                ),
            }
        )
        return self.async_show_form(
            step_id="init",
            data_schema=schema,
            description_placeholders={"thermostats": str(len(climates))},
        )
