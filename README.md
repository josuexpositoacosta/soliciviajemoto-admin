# SoliciViajeMoto Admin

App de administración de **SoliciViajeMoto**: gestiona las **licencias** (una por teléfono, prueba
gratuita de 30 días y suscripción) y **supervisa quién usa** la app de viajes.

- **Tecnología:** Angular + Ionic + Capacitor. Responsiva: APK Android y panel web con el mismo código.
- **Backend:** Supabase compartido con la app de viajes.
- **Acceso:** con cuenta de Google; solo usuarios con rol `admin`.

## Documentación

La base de conocimiento, el backend (`supabase/`) y la lista de tareas viven en el repositorio de la
app de viajes:
[josuexpositoacosta/soliciviajemoto → docs/](https://github.com/josuexpositoacosta/soliciviajemoto/tree/main/docs).
Lo específico de esta app: [05-app-admin.md](https://github.com/josuexpositoacosta/soliciviajemoto/blob/main/docs/05-app-admin.md).

## Estado

En preparación — fase 0 (cimientos).

## Ramas

- `main`: versiones estables etiquetadas.
- `develop`: integración.
- `feat/…`, `fix/…`, `docs/…`, `chore/…`: una tarea cada una, salen de `develop` y vuelven a ella.
