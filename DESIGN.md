---
name: Gestión Académica SENA
description: Sistema de diseño operativo institucional SENA sobre servidor local JSON.
colors:
  sena-green: "#247300"
  sena-green-deep: "#1b5900"
  sena-green-bright: "#39a900"
  sena-green-soft: "#eef8e8"
  forest-ink: "#0e1f18"
  forest-panel: "#142a21"
  forest-border: "#223e32"
  canvas: "#f5f7f6"
  surface: "#ffffff"
  surface-subtle: "#f8fbf9"
  border: "#dde6e0"
  text-dark: "#102119"
  text-muted: "#4b5f54"
  danger: "#b91c1c"
  danger-soft: "#fef2f2"
  warning: "#92400e"
  warning-soft: "#fffbeb"
  info: "#0369a1"
typography:
  headline:
    fontFamily: "DM Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "clamp(1.65rem, 1.38rem + 0.8vw, 2.05rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  title:
    fontFamily: "DM Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.08rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "DM Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.94rem"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.87rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "999px"
spacing:
  xs: "0.35rem"
  sm: "0.65rem"
  md: "1rem"
  lg: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.sena-green}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    padding: "0.55rem 1.05rem"
    height: "2.6rem"
  button-primary-hover:
    backgroundColor: "{colors.sena-green-deep}"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-dark}"
    rounded: "{rounded.sm}"
    padding: "0.55rem 1.05rem"
    height: "2.6rem"
---

# Design System · Gestión Académica SENA

## Overview

Superficie de modo **Operate** para gestión académica SENA: barra lateral institucional verde bosque (`#0e1f18`), lienzo mineral (`#f5f7f6`), tarjetas limpias y verde SENA accesible (`#247300`).

## Colors

- **Primary:** `#247300` (`5.8:1` con blanco), `#1b5900` (`:hover`), `#39a900` (solo punto de estado), `#eef8e8` (chips activos).
- **Shell oscuro:** `#0e1f18`, `#142a21`, `#223e32`.
- **Neutros:** `#f5f7f6`, `#ffffff`, `#f8fbf9`, `#dde6e0`, `#102119`, `#4b5f54`.
- **Semánticos:** peligro `#b91c1c` / `#fef2f2`, alerta `#92400e` / `#fffbeb`, info `#0369a1`.

## Typography

- **UI:** `DM Sans` (`tabular-nums` en métricas y tablas). **Datos/JSON:** `JetBrains Mono`.
- **Raíz responsiva:** `16px` escritorio, `16.5px`–`17px` móvil, `18.5px` TV Full HD y `21px` TV 4K.

## Layout

- Barra superior sticky (`z-index: 1000`) con auto-ocultamiento al bajar scroll (`topbar--hidden`), sidebar fija en escritorio y deslizable en móvil (`z-index: 1100`, overlay `1050`), modales (`1200`) y toasts (`1300`).
- En `<= 860px`, las tablas se transforman en tarjetas verticales con `data-label` y cero scroll horizontal.

## Elevation & Depth

Diseño plano por separación tonal y bordes de `1px`. Sombras solo en tarjetas móviles (`--shadow-sm`), modales y toasts (`--shadow-md`).

## Shapes

Radios `8px` / `12px` / `16px` / `999px`. Sin barras decorativas unilaterales ni tarjetas anidadas.

## Components

Botones `>= 2.6rem` (`>= 2.7rem` táctil en móvil) con bloqueo `disabled` al guardar; validación inline en `input`/`change`/`blur`/`paste`; notas `.grade-pass` / `.grade-low`; Centro JSON con `pre-wrap` móvil.

## Do's and Don'ts

- **Sí:** `z-index >= 1000`, contraste `>= 4.5:1`, sin toasts al cargar, divisores finos en listas.
- **No:** texto blanco sobre `#39a900`, scroll horizontal en móvil ni colores inline fuera de tokens.
