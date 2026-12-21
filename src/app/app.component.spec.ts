import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { AuthService } from './core/auth/auth.service';
import { ADMIN, AuthFalso } from '../testing/auth-falso';
import { PANTALLAS } from './core/navegacion/navegacion';
import { routes } from './app.routes';

describe('AppComponent', () => {
  let auth: AuthFalso;

  beforeEach(async () => {
    auth = new AuthFalso();
    auth.usuario.set(ADMIN);
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter(routes), { provide: AuthService, useValue: auth.comoServicio() }],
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

  it('con sesión de administrador muestra su cuenta y «Salir» en el menú', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.cuenta-correo')?.textContent).toContain(ADMIN.email);
    expect(el.querySelector('.avatar')?.textContent?.trim()).toBe('JE');
    expect(el.querySelector('button.salir')).not.toBeNull();
  });

  it('sin sesión de administrador el menú está desactivado', () => {
    auth.usuario.set(null);
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect((el.querySelector('ion-menu') as HTMLIonMenuElement).disabled).toBe(true);
    expect(el.querySelector('.cuenta')).toBeNull();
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
