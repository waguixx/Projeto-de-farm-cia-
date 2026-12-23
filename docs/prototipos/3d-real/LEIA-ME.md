# Protótipo 3D real (three.js)

O Wagner aprovou o visual deste protótipo no celular dele em 2026-12-23. No print, a tela mostrava "FPS agora: 60", com a guarda sem disparar, antialias ligado e DPR automático.

O código vive no branch local `prototipo-3d-real`, que não foi enviado ao GitHub. Os patches desta pasta guardam o protótipo para ele não se perder:

- `0001-*.patch`: protótipo 3D atrás da chave `?r3d=1` (src/r3d.ts, r3d-models.ts, r3d-shaders.ts, r3d-guard.ts);
- `0002-*.patch`: painel de teste de FPS do Lote 0 (src/teste-fps.ts, `npm run build:teste-fps`).

Base dos patches: commit `abd309c`.

Para recriar:

    git checkout -b prototipo-3d-real abd309c
    git am docs/prototipos/3d-real/*.patch
