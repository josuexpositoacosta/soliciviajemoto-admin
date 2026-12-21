import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { PANTALLAS } from './core/navegacion/navegacion';
import { routes } from './app.routes';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('se crea', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('muestra una entrada de menú por pantalla', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('.menu-list ion-item');
    expect(items.length).toBe(PANTALLAS.length);
  });

  it('el contenido principal ocupa todo el ancho en el móvil (si no, la app sale en blanco)', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const contenido = (fixture.nativeElement as HTMLElement).querySelector('.contenido-principal');
    expect(contenido).not.toBeNull();
    expect(getComputedStyle(contenido!).flexGrow).toBe('1');
  });

  it('pliega y despliega el menú', () => {
    const app = TestBed.createComponent(AppComponent).componentInstance;
    const antes = app.plegado();
    app.alternarPlegado();
    expect(app.plegado()).toBe(!antes);
  });
});

describe('rutas', () => {
  it('cada pantalla del menú tiene ruta', () => {
    const rutas = routes.map(r => r.path);
    for (const p of PANTALLAS) {
      expect(rutas).toContain(p.ruta);
    }
  });
});
