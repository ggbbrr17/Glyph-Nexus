# GLP v0.1 — Glyph Protocol (brief)

This document describes the minimal node schema used across Glyph-Nexus.

Node schema (JSON):
- id: string (UUID)
- type: string (e.g., 'cognitive', 'composite')
- symbol: string (short glyph or identifier)
- data: object
  - intent: short description of node purpose
  - context: broader context string
  - connections: array of node ids
- meta: object
  - created: unix timestamp ms
  - version: integer
