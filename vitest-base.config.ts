import { defineConfig } from 'vitest/config';

// Configuración que el constructor de pruebas de Angular (@angular/build:unit-test) mezcla con la suya.
export default defineConfig({
  test: {
    // La primera prueba de cada pantalla carga Ionic entero: con la PC ocupada pasa de los 5 s de fábrica.
    testTimeout: 30_000,
    // Ionic importa carpetas sin index.js, que Node no resuelve: Vitest lo procesa en vez de cargarlo tal cual.
    server: { deps: { inline: [/@ionic\//, /@stencil\//, /ionicons/] } },
  },
});
