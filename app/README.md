# 100 Ronic Dijeron

Juego estilo "100 mexicanos dijeron" para la posada. Es una sola app de Angular con dos pantallas:

| Ruta    | Dónde se abre         | Qué hace                                   |
| ------- | --------------------- | ------------------------------------------ |
| `/game` | PC conectada al proyector | Pantalla del juego (solo muestra)      |
| `/ipad` | iPad del host         | Control: equipo en turno, respuestas, X, siguiente |

La PC corre un servidor de Node muy pequeño (`server/server.mjs`) que sirve la app y conecta el iPad con la pantalla por WebSocket. Todo es local, solo se necesita estar en el mismo WiFi. El servidor guarda el estado en `server/state.json`, así que si se recarga la pantalla o el iPad, el juego sigue donde iba.

## Cómo arrancarlo (día del evento)

Requisito: Node.js 22 o más nuevo en la PC.

```bash
cd app
npm install      # solo la primera vez
npm start        # compila y levanta el servidor en el puerto 3000
```

La consola muestra las direcciones:

```
Pantalla (esta PC):  http://localhost:3000/game
iPad (mismo WiFi):   http://192.168.x.x:3000/ipad
```

1. En la PC abre `/game` en Chrome, haz clic una vez (activa el sonido y la pantalla completa).
2. En el iPad abre la dirección `/ipad` en Safari. Tip: "Compartir → Agregar a pantalla de inicio" para que se vea sin barras.

> Si Windows pregunta por el firewall al arrancar Node, hay que **permitir** el acceso en redes privadas; si no, el iPad no se conecta.

## Cómo se juega desde el iPad

1. **Inicio**: elige el juego (Juego 1, 2, 3…) y toca **COMENZAR**.
2. **Ronda N**: toca **COMENZAR** para mostrar el tablero.
3. **Tablero**:
   - Toca la caja de un equipo para darle el turno ("En turno").
   - Toca una respuesta para revelarla: los puntos (× multiplicador de la ronda) se suman al equipo en turno.
   - Toca una X del equipo para marcar un strike (la pantalla muestra la X grande). Tocar una X ya marcada la quita.
   - Al **tercer strike** sale TEAM BACK automáticamente y el turno pasa al otro equipo para robar:
     - si atina (tocas su respuesta), se lleva todos los puntos de la ronda;
     - si falla (tocas una X suya), la ronda es del primer equipo.
   - Al terminar la ronda aparece el banner de ganador. Puedes tocar las respuestas que faltaron para mostrarlas **sin sumar puntos**.
   - **SIGUIENTE**: termina la ronda / pasa a la siguiente / muestra el resultado final.
4. **Final**: pantalla de ganador. SIGUIENTE regresa al inicio para elegir el siguiente juego (el marcador se reinicia).

**Lápiz (✎)**: corregir puntos (±1, ±10 o escribir el número), strikes, ocultar una respuesta revelada por error (resta sus puntos), reabrir o reiniciar la ronda, volver al inicio.

## Preguntas

Están en `public/data/juegos.json`:

```json
{
  "juegos": [
    {
      "nombre": "Juego 1",
      "rondas": [
        {
          "pregunta": "¿Qué excusa da un compañero cuando llega tarde?",
          "respuestas": [
            { "texto": "Había mucho tráfico", "puntos": 35 },
            { "texto": "No sonó mi alarma", "puntos": 30 }
          ]
        }
      ]
    }
  ]
}
```

- El número de respuestas por ronda es libre (el tablero se ajusta).
- Multiplicador: ronda 1 = x1, ronda 2 = x2, ronda 3 = x3. Se puede forzar con `"multiplicador": 2` en una ronda.
- Después de editar el JSON hay que volver a correr `npm start` (o `npm run build`).

## Sonidos

Pon los archivos en `public/assets/sounds/` con estos nombres (si falta alguno, simplemente no suena):

| Archivo        | Cuándo suena                 |
| -------------- | ---------------------------- |
| `intro.mp3`    | Pantalla "Ronda N"           |
| `reveal.mp3`   | Se revela una respuesta      |
| `strike.mp3`   | X                            |
| `teamback.mp3` | Robo de puntos               |
| `ganador.mp3`  | Ganador de la ronda          |
| `final.mp3`    | Ganador del juego            |

## Desarrollo

```bash
npm run dev     # servidor WS + ng serve con recarga en vivo (http://localhost:4200/game y /ipad)
```

`/game?auto` abre la pantalla sin el aviso de "haz clic" (útil si Chrome ya permite el audio, por ejemplo con `--autoplay-policy=no-user-gesture-required`).

Las reglas del juego están en `src/app/core/game-logic.ts`.
