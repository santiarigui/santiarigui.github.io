# Guía del código de Arrigui.me

Esta guía describe la versión estable del portafolio. Está escrita para que puedas ubicar cada parte, entender cómo se conectan y saber qué revisar al hacer cambios.

## 1. Cómo está construido

El sitio tiene un **frontend estático** y usa **Firebase** como backend administrado:

```text
Navegador
  ├── index.html + style.css + main.js     Portafolio y juego
  └── firebase-leaderboard.js              Inicio de sesión y ranking
             │
             ├── Firebase Authentication   Identidad anónima por navegador
             └── Realtime Database         Puntajes y apodos
                    └── firebase-database.rules.json  Permisos y validaciones
```

GitHub Pages entrega los archivos del frontend. No hay un servidor propio escrito en Node, Python u otro lenguaje: Firebase presta los servicios de autenticación y base de datos. Las reglas de Firebase son la protección que se aplica en el servidor de la base de datos.

## 2. Recorrido de los archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | Contenido y estructura: portada, perfil, comunidad AWS, proyectos, tecnologías, contacto, espacio personal, juego y ranking. También conecta los archivos CSS y JavaScript. |
| `assets/css/style.css` | Apariencia, disposición adaptable a móvil, colores, ilustraciones CSS, transiciones y animaciones. Las variables de color y tipografía están al comienzo en `:root`. |
| `assets/js/main.js` | Animaciones de fondo y desplazamiento; revela elementos al entrar en pantalla; dibuja y controla el juego del dinosaurio. |
| `assets/js/firebase-config.js` | Configuración pública de la aplicación web de Firebase. No contiene una contraseña de servidor. |
| `assets/js/firebase-leaderboard.js` | Conecta Firebase, inicia sesión anónimamente, lee el Top 5, valida el apodo en la interfaz y guarda la mejor marca. |
| `firebase-database.rules.json` | Reglas del servidor de Realtime Database: quién puede leer o escribir y qué forma deben tener los datos. |
| `FIREBASE_SETUP.md` | Pasos de configuración de Firebase Console. |
| `scripts/check_site.py` | Comprobaciones básicas del HTML, enlaces y recursos locales, UTF-8 y delimitadores CSS. |
| `.github/workflows/site-checks.yml` | Ejecuta la revisión del sitio y la comprobación sintáctica de JavaScript en GitHub Actions. |
| `assets/images/` | Fotografías usadas en la sección personal. |
| `favicon.svg`, `robots.txt`, `sitemap.xml`, `CNAME` | Icono de pestaña, instrucciones para buscadores, mapa del sitio y dominio personalizado. |

## 3. Frontend: página, estilo y animaciones

### Estructura HTML

`index.html` organiza las secciones de arriba hacia abajo. Los atributos `id` permiten enlazar a una sección (por ejemplo `#proyectos`); las clases permiten aplicar estilos y seleccionar elementos desde JavaScript. Los atributos `aria-*` aportan nombres y estados accesibles a lectores de pantalla.

Al final del documento se cargan los scripts. `main.js` usa `defer`, por lo que se ejecuta después de analizar el HTML. El archivo del ranking usa `type="module"` porque importa el SDK de Firebase desde Google.

### CSS

`style.css` define el tema en variables CSS y luego las reglas de cada sección, sus estados y sus animaciones. Las reglas `@media` adaptan el diseño a pantallas estrechas y `prefers-reduced-motion` reduce movimiento si el sistema operativo lo solicita. Las clases `.motion-ready`, `[data-reveal]` e `.is-visible` trabajan junto con `main.js` para revelar textos al desplazarse.

### JavaScript principal y juego

`main.js` está encapsulado en una función inmediata para no dejar variables generales sueltas. Sus partes principales son:

1. **Fondo de partículas:** prepara el canvas, ajusta su resolución, mueve puntos y dibuja líneas cercanas. Se detiene o simplifica al ocultar la pestaña y respeta movimiento reducido.
2. **Transición entre secciones:** calcula el avance del desplazamiento y actualiza variables CSS del portal hacia el espacio personal.
3. **Juego:** dibuja el dinosaurio, el suelo y los cactus en un canvas. `requestAnimationFrame` actualiza la partida; la velocidad aumenta gradualmente con un límite y la distancia entre cactus depende de esa velocidad. Espacio, flecha arriba o toque hacen saltar.
4. **Fin de partida:** conserva el récord local en `localStorage` si el navegador lo permite y emite el evento `arrigui:score-ready` para que el módulo del ranking ofrezca guardar el puntaje.
5. **Revelado de contenido:** `IntersectionObserver` agrega `.is-visible` cuando los textos y bloques aparecen en pantalla.

El puntaje del juego se calcula en el navegador; por eso las reglas limitan formato y valores, pero no convierten el juego en un sistema antitrampas. No se deben usar estos puntajes para concursos con premios de valor económico.

## 4. Backend Firebase y base de datos

### Configuración y autenticación

`firebase-config.js` entrega al módulo la configuración pública del proyecto. `firebase-leaderboard.js` carga Firebase, crea una sesión anónima y usa el identificador de esa sesión (`uid`) para que cada visitante tenga una entrada propia, sin pedir correo ni contraseña.

Firebase Realtime Database es la base de datos en tiempo real. El nodo `arcadeScores` guarda una entrada por visitante:

```json
{
  "arcadeScores": {
    "UID_DE_FIREBASE": {
      "uid": "UID_DE_FIREBASE",
      "nickname": "Apodo",
      "score": 120
    }
  }
}
```

El módulo observa las cinco marcas más altas y las ordena de mayor a menor para mostrar el ranking. Al enviar una marca usa una transacción sobre la entrada del visitante; se conserva el mejor puntaje de ese `uid`, no se reemplaza por una marca menor.

### Reglas de seguridad

Las reglas en `firebase-database.rules.json` son autoridad para la base de datos:

- Lectura pública únicamente del ranking.
- Escrituras solo con sesión autenticada y solo sobre el nodo cuyo nombre coincide con el `uid` de esa sesión.
- Apodos de 2 a 16 caracteres.
- Puntajes numéricos entre 1 y 99.999; la marca guardada no puede disminuir.
- Campos extra rechazados.

La interfaz también valida el apodo para dar respuesta rápida, pero la validación del navegador puede saltarse. Por eso las reglas vuelven a validar en el servidor.

La clave `apiKey` de Firebase para aplicaciones web no es una contraseña: es normal que esté en el frontend. La seguridad depende de Authentication, las reglas de Realtime Database y la configuración de dominios autorizados; nunca publiques credenciales privadas de administrador o cuentas de servicio.

## 5. Cómo ejecutar y comprobar cambios

Desde la carpeta raíz del sitio puedes levantar un servidor local:

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000`. Para probar el ranking, Firebase debe tener Authentication anónima activada, la base Realtime Database creada y las reglas publicadas. Si Firebase rechaza el inicio de sesión, revisa los dominios autorizados en Authentication.

Ejecuta los controles estáticos así:

```bash
python3 scripts/check_site.py
node --check assets/js/main.js
node --check assets/js/firebase-config.js
node --check assets/js/firebase-leaderboard.js
```

Estas comprobaciones encuentran errores comunes de archivo y sintaxis; no reemplazan abrir la página y jugar en un navegador.

## 6. Flujo de trabajo seguro con ramas

`main` es la versión que publica GitHub Pages. Para experimentar, crea o usa una rama separada (por ejemplo `experimentos/arcade-2000`), modifica ahí y revisa el sitio en local. Cuando esté bien, abre un pull request hacia `main` y revisa que **Site checks** termine correctamente. No publiques experimentos directamente en `main`.

La comprobación automática corre en cada pull request y en cada push a `main`. Para que un fallo bloquee la integración, GitHub debe configurar el control **Validate static site** como revisión obligatoria de la rama; mientras tanto, Actions informa el resultado pero no impide por sí solo un push directo.
