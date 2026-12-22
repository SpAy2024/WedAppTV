# Pruebas en televisor o simulador

Anota el modelo del TV y su versión de webOS. Para ver errores: `ares-inspect --device MI_TV --app com.spaytv.app --open`.

## Arranque
- [ ] Aparece la interfaz. Si ves "No se pudo iniciar SPAY TV", copia el texto entre paréntesis.
- [ ] En webOS 4.x (2018 y 2019) arranca igual que en un modelo nuevo.

## Control remoto
- [ ] Las flechas mueven el foco y siempre se ve dónde está. Mantener una flecha pulsada no se atasca.
- [ ] BACK cierra diálogo o menú, vuelve de pantalla y en Inicio ofrece salir. SALIR cierra la app.
- [ ] El puntero del Magic Remote enfoca y selecciona.
- [ ] En el reproductor: OK, PLAY, PAUSE, STOP, REW, FF y BACK (si tu mando tiene esas teclas).

## Video (con cada "Video de prueba" de Configuración)
- [ ] Empieza a reproducir, permite saltar y reanuda al volver a entrar.
- [ ] Muestra de Apple: anota qué opciones de AUDIO y SUBTÍTULOS aparecen y si cambian.
- [ ] Sintel en una serie: se ven los subtítulos y pasa al siguiente episodio.
- [ ] Abrir y cerrar el reproductor 10 veces seguidas: siempre vuelve a reproducir.

## Interrupciones
- [ ] Durante un video, abrir Home u otra app y volver: queda en pausa o muestra REINTENTAR y conserva la posición.
- [ ] Quitar la red: aparece "Sin conexión a internet" (depende de que el TV lo notifique).
- [ ] Quitar la red durante un video: tras agotarse lo descargado, hasta 30 s después aparece REINTENTAR.
- [ ] Recuperar la red: el aviso desaparece y las filas con error se vuelven a cargar.
- [ ] Apagar y encender el TV: se conservan sesión, perfil y progreso.

## Rendimiento
- [ ] Recorrer Inicio, Películas y Series durante 10 minutos sin cierres ni lentitud creciente.
