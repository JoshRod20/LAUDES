# LAUDATIO PWA (React + Vite + Firebase)

## Estructura
```
src/
  config/      firebase.js, constants.js
  lib/         music.js, dates.js, text.js, flash.js   (lógica pura, sin React)
  services/    firestore.js, catalog.js, maintenance.js (acceso a Firestore)
  context/     AuthContext, DataContext, ToastContext, PrintContext
  hooks/       useForm, useTheme, useCollection, useFlash
  routes/      AppRoutes.jsx, ProtectedRoute.jsx
  components/  layout/ ui/ music/ agenda/ calendar/ notices/
  pages/       páginas públicas  ·  pages/admin  formularios del coordinador
  styles/      tokens, base, layout, ui, music, print
```

## Puesta en marcha
1. `npm install`
2. Copia `.env.example` a `.env` y llena los datos de tu app web de Firebase.
3. Firebase Console → Authentication → activa **Correo/contraseña** y crea la cuenta del coordinador.
4. Firestore → crea el documento `admins/{UID del coordinador}` (puede estar vacío). Ese documento es lo que da permisos.
5. `firebase deploy --only firestore:rules` y luego `npm run build && firebase deploy --only hosting`.
6. El coordinador entra en `https://tu-dominio/coordinador`. Las rutas `/admin/*` redirigen ahí si no hay sesión de coordinador.

Colecciones: `categories` (con `subs[]`), `songs`, `agendas`, `events`, `notices`.
