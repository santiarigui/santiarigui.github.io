# Configurar el ranking global con Firebase gratis

## 1. Crear el proyecto

1. Abre [Firebase Console](https://console.firebase.google.com/) e inicia sesión con Google.
2. Pulsa **Add project** y ponle un nombre, por ejemplo `Arrigui Arcade`.
3. Puedes dejar Google Analytics desactivado para este minijuego.
4. Cuando el proyecto esté listo, pulsa el ícono **Web (`</>`)** para registrar una app web. Ponle `Arrigui Portfolio` y copia su objeto `firebaseConfig`.

## 2. Crear la base de datos

1. En **Build → Realtime Database**, pulsa **Create Database**.
2. Escoge una ubicación cercana y selecciona **Locked mode**.
3. En la pestaña **Rules**, reemplaza las reglas por todo el contenido de [firebase-database.rules.json](firebase-database.rules.json) y pulsa **Publish**.

Las reglas dejan el ranking visible para los visitantes, pero cada apodo solo puede modificar su propia marca. La página usa autenticación anónima para identificar cada navegador sin pedir correo o contraseña.

## 3. Activar visitas anónimas

En **Build → Authentication → Sign-in method**, habilita **Anonymous**. Luego, en los ajustes de Authentication, agrega `arrigui.me` a **Authorized domains**.

## 4. Pegar la configuración web

En **Project settings → General → Your apps**, copia los campos `apiKey`, `authDomain`, `databaseURL`, `projectId` y `appId` en [firebase-config.js](assets/js/firebase-config.js). El `databaseURL` aparece también en la página de Realtime Database.

No necesitas copiar una clave secreta: la configuración de una app web de Firebase es pública y las reglas de la base de datos controlan el acceso.
