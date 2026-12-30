---
name: clima-local
description: Use when the user asks about current weather, temperature or sky conditions ("qué tiempo hace", "clima", "temperatura", "¿llueve?"), in Barcelona or any other city.
---

# Clima local

Datos actuales de Open-Meteo (sin clave de API). Ubicación por defecto: **Barcelona, España**; no geolocalizar por IP.

## Consulta

Barcelona:

```bash
curl -s "https://api.open-meteo.com/v1/forecast?latitude=41.3874&longitude=2.1686&current=temperature_2m,weather_code&timezone=Europe%2FMadrid"
```

Otra ciudad: obtener primero `latitude`, `longitude` y `timezone`, y usarlos en la consulta anterior.

```bash
curl -s -G "https://geocoding-api.open-meteo.com/v1/search" --data-urlencode "name=Girona" -d "count=1" -d "language=es"
```

## Respuesta

En español y en **una sola línea**: hora del dato (`current.time`, hora local de la ciudad), temperatura y estado del cielo.

> A las 18:00 en Barcelona: 14,4 °C, parcialmente nublado.

## `weather_code` (WMO)

| Código | Estado |
|---|---|
| 0 | despejado |
| 1 | mayormente despejado |
| 2 | parcialmente nublado |
| 3 | cubierto |
| 45, 48 | niebla |
| 51, 53, 55 | llovizna |
| 56, 57 | llovizna helada |
| 61, 63, 65 | lluvia |
| 66, 67 | lluvia helada |
| 71, 73, 75, 77 | nieve |
| 80, 81, 82 | chubascos |
| 85, 86 | chubascos de nieve |
| 95, 96, 99 | tormenta |

## Si falla

El aviso de Bash `claude-…-cwd: No such file or directory` marca código 1 aunque `curl` haya devuelto el JSON: usar los datos. Sin JSON, decir que no se pudo consultar; no estimar.
