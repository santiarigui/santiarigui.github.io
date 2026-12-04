# Configurar Firebase para el ranking

El portafolio es estático y se publica en GitHub Pages. Firebase proporciona la autenticación anónima y la base de datos del ranking; no se instala un servidor propio.

## 1. Proyecto y aplicación web

1. Abre [Firebase Console](https://console.firebase.google.com/) e inicia sesión con Google.
2. Crea o selecciona el proyecto `arrigui-arcade`.
3. En **Configuración del proyecto → General → Tus aplicaciones**, registra o selecciona la aplicación web del portafolio.
4. Copia la configuración web y revisa que sus campos estén en `assets/js/firebase-config.js`: `apiKey`, `authDomain`, `databaseURL`, `projectId` y `appId`.

La configuración web es pública. No copies claves privadas de administrador, contraseñas ni archivos de cuentas de servicio al sitio.

## 2. Realtime Database y reglas

1. En **Compilación → Realtime Database**, crea la base de datos en una región cercana.
2. Abre la pestaña **Reglas**.
3. Copia el contenido de [`firebase-database.rules.json`](firebase-database.rules.json) y publícalo.

Las reglas permiten consultar el ranking; cada visitante autenticado solo puede escribir en el registro asociado a su propio `uid`. También validan el apodo, el rango del puntaje y los campos permitidos.

## 3. Authentication anónima

1. Ve a **Compilación → Authentication → Método de acceso**.
2. Activa **Anónimo**.
3. En los ajustes de Authentication, incluye `arrigui.me` entre los dominios autorizados. Para pruebas locales, autoriza también `localhost` si no aparece.

La autenticación anónima crea una identidad para el navegador sin solicitar correo ni contraseña.

## 4. Cómo comprobar que está conectado

Abre la sección del juego. El indicador del ranking debe cambiar a **EN LÍNEA** y cargar hasta cinco marcas. Al terminar una partida, escribe un apodo de 2 a 16 caracteres y envía la marca. En Realtime Database aparecerá bajo `arcadeScores`.

Si aparece **SIN CONEXIÓN**, revisa la URL `databaseURL`, la configuración web, el método anónimo, los dominios autorizados y las reglas publicadas. La guía del código está en [`docs/GUIA-DEL-CODIGO.md`](docs/GUIA-DEL-CODIGO.md).
