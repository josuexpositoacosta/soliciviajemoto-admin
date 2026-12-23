import {
  ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, computed, inject, input, output, signal, viewChild,
  type OnInit,
} from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { MOTIVO_MAX, errorMotivo } from '../../core/licencias/licencia';
import { ErrorServidor, mensajeDe } from '../../core/supabase/consulta';
import {
  IMPEDIMENTOS, TEXTOS_DESHACER, textoBaja, textoUltimoUso,
  type CriterioBaja, type FilaResultado, type FilaVistaPrevia, type ResultadoBaja, type ResultadoDeshacer,
} from '../../core/uso/uso';
import { UsoService } from '../../core/uso/uso.service';

type Paso = 'cargando' | 'revisar' | 'confirmar' | 'resultado' | 'confirmar-deshacer' | 'deshecho';

/**
 * Desactivar varias licencias: vista previa del servidor, motivo, confirmación, resultado persona por persona y
 * «Deshacer». Nada se guarda sin pulsar la confirmación.
 */
@Component({
  selector: 'app-lote-baja',
  templateUrl: 'lote-baja.component.html',
  imports: [IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoteBajaComponent implements OnInit {
  private readonly servicio = inject(UsoService);

  readonly ids = input.required<string[]>();
  readonly criterio = input.required<CriterioBaja>();
  /** true si algo cambió en el servidor (o pudo cambiar): hay que volver a leer la lista. */
  readonly cerrar = output<boolean>();

  readonly paso = signal<Paso>('cargando');
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);
  readonly motivo = signal('');
  readonly previa = signal<FilaVistaPrevia[]>([]);
  readonly resultados = signal<FilaResultado<ResultadoBaja>[]>([]);
  readonly deshechos = signal<FilaResultado<ResultadoDeshacer>[]>([]);

  readonly aptos = computed(() => this.previa().filter(f => !f.impedimento));
  readonly excluidos = computed(() => this.previa().filter(f => f.impedimento));
  readonly desactivadas = computed(() => this.resultados().filter(r => r.resultado === 'desactivada').length);
  readonly reactivadas = computed(() => this.deshechos().filter(r => r.resultado === 'reactivada').length);

  readonly motivoMax = MOTIVO_MAX;
  readonly impedimentos = IMPEDIMENTOS;
  readonly textoBaja = textoBaja;
  readonly textosDeshacer = TEXTOS_DESHACER;
  readonly ultimoUso = textoUltimoUso;

  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');
  /** El mismo en cada reintento de este lote: así el servidor no lo aplica dos veces. */
  private readonly lote = crypto.randomUUID();
  private enviado = false;

  constructor() {
    // Cada paso empieza por su título: con lector de pantalla o teclado no se pierde el sitio.
    let anterior: Paso | null = null;
    afterRenderEffect(() => {
      const paso = this.paso();
      const titulo = this.titulo()?.nativeElement;
      if (titulo && paso !== anterior) {
        anterior = paso;
        titulo.focus();
      }
    });
  }

  ngOnInit(): void {
    void this.ver();
  }

  async ver(): Promise<void> {
    this.paso.set('cargando');
    this.error.set(null);
    try {
      this.previa.set(await this.servicio.vistaPrevia(this.ids(), this.criterio()));
      this.paso.set('revisar');
    } catch (e) {
      this.error.set(mensajeDe(e));
    }
  }

  escribirMotivo(e: Event): void {
    this.motivo.set((e.target as HTMLTextAreaElement).value);
    this.error.set(null);
  }

  continuar(): void {
    const mal = errorMotivo(this.motivo());
    this.error.set(mal);
    if (!mal) this.paso.set('confirmar');
  }

  volver(paso: Paso): void {
    this.error.set(null);
    this.paso.set(paso);
  }

  async desactivar(): Promise<void> {
    await this.guardar(async () => {
      this.enviado = true;
      const ids = this.aptos().map(f => f.id);
      this.resultados.set(await this.servicio.desactivar(this.lote, ids, this.criterio(), this.motivo()));
      this.paso.set('resultado');
    }, 'Se cortó la conexión y no se sabe si se guardó. Pulsa otra vez: no se desactivará dos veces.');
  }

  async deshacer(): Promise<void> {
    await this.guardar(async () => {
      this.deshechos.set(await this.servicio.deshacer(this.lote));
      this.paso.set('deshecho');
    }, 'Se cortó la conexión y no se sabe si se reactivaron. Pulsa otra vez: repetirlo no hace daño.');
  }

  salir(): void {
    this.cerrar.emit(this.enviado);
  }

  private async guardar(tarea: () => Promise<void>, sinRespuesta: string): Promise<void> {
    if (this.guardando()) return;
    this.guardando.set(true);
    this.error.set(null);
    try {
      await tarea();
    } catch (e) {
      this.error.set(e instanceof ErrorServidor && e.sinRespuesta ? sinRespuesta : mensajeDe(e));
    } finally {
      this.guardando.set(false);
    }
  }
}
