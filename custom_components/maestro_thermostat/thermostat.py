from __future__ import annotations

import asyncio
from typing import Any

import voluptuous as vol

from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import Unauthorized
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store

from .const import DOMAIN

STORE_KEY = f"{DOMAIN}.thermostat_targets"
LEGACY_KEY = "maestro_cards.thermostat_targets"


@callback
def async_register_thermostat(hass: HomeAssistant) -> None:
    if hass.data.get(f"{DOMAIN}_thermostat"):
        return
    hass.data[f"{DOMAIN}_thermostat"] = {"store": Store(hass, 1, STORE_KEY), "data": None, "lock": asyncio.Lock()}
    websocket_api.async_register_command(hass, ws_targets)
    websocket_api.async_register_command(hass, ws_targets_set)


def _check(connection: websocket_api.ActiveConnection, entity_id: str, policy: str) -> None:
    if not connection.user.permissions.check_entity(entity_id, policy):
        raise Unauthorized(entity_id=entity_id)


async def _data(hass: HomeAssistant) -> dict[str, dict[str, float]]:
    slot = hass.data[f"{DOMAIN}_thermostat"]
    if slot["data"] is None:
        async with slot["lock"]:
            if slot["data"] is None:
                data = await slot["store"].async_load()
                if data is None:
                    data = await Store(hass, 1, LEGACY_KEY).async_load() or {}
                    if data:
                        await slot["store"].async_save(data)
                slot["data"] = data
    return slot["data"]


@websocket_api.websocket_command(
    {vol.Required("type"): "maestro_thermostat/thermostat/targets", vol.Required("entity_id"): cv.string}
)
@websocket_api.async_response
async def ws_targets(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    _check(connection, msg["entity_id"], POLICY_READ)
    data = await _data(hass)
    connection.send_result(msg["id"], data.get(msg["entity_id"], {}))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "maestro_thermostat/thermostat/targets/set",
        vol.Required("entity_id"): cv.string,
        vol.Required("mode"): vol.In(["heat", "cool"]),
        vol.Required("temperature"): vol.Coerce(float),
    }
)
@websocket_api.async_response
async def ws_targets_set(hass: HomeAssistant, connection, msg: dict[str, Any]) -> None:
    _check(connection, msg["entity_id"], POLICY_CONTROL)
    data = await _data(hass)
    entry = data.setdefault(msg["entity_id"], {})
    if entry.get(msg["mode"]) != msg["temperature"]:
        entry[msg["mode"]] = msg["temperature"]
        hass.data[f"{DOMAIN}_thermostat"]["store"].async_delay_save(lambda: data, 2)
    connection.send_result(msg["id"], entry)
