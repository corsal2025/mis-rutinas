# Mis rutinas

App de entrenamiento para el celular (PWA). Todo el código está en `index.html` (HTML, CSS y JavaScript en un solo archivo).

## Archivos
- `index.html`: la app completa. La versión visible está al final de Ajustes (constante `APPV`).
- `gifs/`: animaciones de los ejercicios.
- `tools/animaciones/`: cómo se generan las animaciones.
- `tec/`: animaciones de técnica (ángulos, mal y bien).
- `voz/`: voz de hombre generada con Kokoro (Apache 2.0); el script está en `tools/voz/`.
- `icons/`, `manifest.webmanifest`, `sw.js`: instalación como app y uso sin internet.
- `LEEME.txt`: pasos para publicarla en un alojamiento con HTTPS.

## Trabajar desde otro computador
1. `git clone https://github.com/corsal2025/mis-rutinas`
2. Dentro de la carpeta: `python3 -m http.server 8000` (o `python -m http.server 8000` en Windows).
3. Abrir `http://localhost:8000` en el navegador.
4. Editar `index.html`, recargar con Ctrl+F5 y, al terminar, `git add -A`, `git commit` y `git push`.

## Pruebas
`pip install playwright && playwright install chromium && python tests/test_app.py`. Correrlas antes de cada `git push`. Al publicar una versión, subir `APPV` en `index.html`; si cambió algo en `gifs/`, `tec/`, `voz/` o `icons/`, ejecutar además `python3 tools/sw_build.py`. El único fallo conocido es la voz de "Estocada búlgara", sin grabar.

## Al cambiar animaciones, voz o iconos
Ejecutar `python3 tools/sw_build.py` antes del commit. Regenera `sw.js` (no se edita a mano) con la huella de cada archivo, y así el celular solo baja lo que cambió.

## Notas
- Los datos del usuario (rutinas, historial, ajustes) se guardan en el navegador de cada dispositivo, con copias internas y respaldo en archivo desde Ajustes > Respaldo. No están en este repositorio.
- Existe otra copia de la app como artefacto de Claude ("Mis rutinas"). Los cambios de este repositorio no llegan solos a ese artefacto: hay que volver a publicarlos allí.
- Cada dirección (GitHub Pages, artefacto, localhost) guarda sus propios datos por separado.
