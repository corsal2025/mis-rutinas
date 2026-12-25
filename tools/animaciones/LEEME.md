# Animaciones
- `scene_h.js`: poses de los 50 ejercicios, atleta con esqueleto e implementos (three.js 0.170).
- `build.py` y `export.py`: arman el atleta (`human.json`) desde MakeHuman: malla base y esqueleto del repositorio oficial `makehumancommunity/makehuman` (CC0), y piel, pelo, polera y zapatillas del paquete npm `makehuman-data`.
- `render.py`: genera los `.webp` de `gifs/`.

Los recursos de MakeHuman no están en este repositorio, solo las imágenes generadas. Las rutas de los scripts apuntan a `/tmp` y hay que adaptarlas.
- `render_sel.py`: genera solo los ejercicios indicados (`python render_sel.py PUERTO SALIDA ejercicio:modo ...`, modo `-` para la animación base o `ang`, `bien`, `mal`). Calidad 25-dic-2026: render a 3x con suavizado, sombras 4096, cámara más cerca, 600 px (480 en mal/bien), WebP calidad 80 y 33% más cuadros.
- Chromium sin descarga externa: paquete npm `@sparticuz/chromium` (`executable_path=/tmp/chromium`).
