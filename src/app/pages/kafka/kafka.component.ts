import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';
import {
  ConsumerGroup,
  KafkaAdminService,
  KafkaTopic,
} from '../../core/services/kafka-admin.service';

@Component({
  selector: 'app-kafka',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="page">
      <div class="title-row">
        <h2>Administración de Kafka</h2>
        <div class="tools">
          <label class="auto">
            <input type="checkbox" [checked]="autoRefresh()" (change)="toggleAuto()" />
            Actualizar cada 5 s
          </label>
          <button type="button" class="btn" (click)="loadAll()">Actualizar</button>
          <a class="btn" [href]="kafkaUiUrl" target="_blank" rel="noopener">Abrir Kafka UI</a>
        </div>
      </div>

      @if (message()) {
        <p [class]="messageClass()">{{ message() }}</p>
      }

      <h3>Tópicos</h3>
      @if (loadingTopics()) {
        <p>Cargando...</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Particiones</th>
              <th>Réplicas</th>
              <th>Min ISR</th>
              <th>Retención</th>
              <th>Política</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (t of topics(); track t.name) {
              <tr>
                <td class="mono">{{ t.name }}</td>
                @if (editing() === t.name) {
                  <td><input type="number" class="small" [min]="t.partitions" max="32" [(ngModel)]="editPartitions" name="ep" /></td>
                  <td>{{ t.replicationFactor }}</td>
                  <td>{{ t.minInsyncReplicas || '-' }}</td>
                  <td><input type="number" class="small" min="1" [(ngModel)]="editRetentionHours" name="er" /> h</td>
                  <td>{{ t.cleanupPolicy || '-' }}</td>
                  <td class="actions">
                    <button type="button" class="btn small primary" (click)="saveEdit(t)">Guardar</button>
                    <button type="button" class="btn small" (click)="cancelEdit()">Cancelar</button>
                  </td>
                } @else {
                  <td>{{ t.partitions }}</td>
                  <td>{{ t.replicationFactor }}</td>
                  <td>{{ t.minInsyncReplicas || '-' }}</td>
                  <td>{{ formatRetention(t.retentionMs) }}</td>
                  <td>{{ t.cleanupPolicy || '-' }}</td>
                  <td class="actions">
                    <button type="button" class="btn small" (click)="startEdit(t)">Editar</button>
                    <button type="button" class="btn small danger" (click)="remove(t)">Eliminar</button>
                  </td>
                }
              </tr>
            } @empty {
              <tr><td colspan="7">No hay tópicos.</td></tr>
            }
          </tbody>
        </table>
      }

      <form class="create" (ngSubmit)="create()">
        <h3>Crear tópico</h3>
        <div class="fields">
          <label>Nombre
            <input type="text" [(ngModel)]="newName" name="name" pattern="[a-zA-Z0-9._-]+" required />
          </label>
          <label>Particiones
            <input type="number" min="1" max="32" [(ngModel)]="newPartitions" name="partitions" required />
          </label>
          <label>Réplicas
            <input type="number" min="1" max="3" [(ngModel)]="newReplicas" name="replicas" required />
          </label>
          <label>Retención (horas, opcional)
            <input type="number" min="1" [(ngModel)]="newRetentionHours" name="retention" />
          </label>
        </div>
        <button type="submit" class="btn primary" [disabled]="creating()">Crear tópico</button>
      </form>

      <h3>Consumer groups</h3>
      @if (loadingGroups()) {
        <p>Cargando...</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Grupo</th>
              <th>Estado</th>
              <th>Miembros</th>
              <th>Tópicos</th>
              <th>Lag</th>
            </tr>
          </thead>
          <tbody>
            @for (g of groups(); track g.groupId) {
              <tr>
                <td class="mono">{{ g.groupId }}</td>
                <td><span class="badge" [class.warn]="g.state !== 'STABLE'">{{ g.state }}</span></td>
                <td>{{ g.members }}</td>
                <td class="mono">{{ g.topics.join(', ') || '-' }}</td>
                <td>
                  <span class="badge" [class.ok]="g.lag === 0" [class.warn]="g.lag > 0">{{ g.lag }}</span>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5">No hay consumer groups.</td></tr>
            }
          </tbody>
        </table>
        <p class="hint">Lag = mensajes publicados que el grupo aún no consumió (fin del log − offset confirmado).</p>
      }
    </section>
  `,
  styles: `
    .page { padding: 1.5rem; max-width: 1100px; margin: 0 auto; }
    .title-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .tools { display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap; }
    .auto { font-size: 0.85rem; color: #555; display: flex; gap: 0.35rem; align-items: center; }
    h3 { margin: 1.75rem 0 0.5rem; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 0.5rem; border-bottom: 1px solid #e5e7eb; text-align: left; font-size: 0.9rem; }
    .mono { font-family: ui-monospace, monospace; font-size: 0.82rem; }
    .actions { display: flex; gap: 0.4rem; }
    .badge { background: #dbeafe; color: #1d4ed8; padding: 0.15rem 0.55rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
    .badge.ok { background: #dcfce7; color: #15803d; }
    .badge.warn { background: #fef3c7; color: #b45309; }
    .btn { padding: 0.45rem 0.9rem; border-radius: 6px; border: 1px solid #2563eb; background: #fff; color: #2563eb; cursor: pointer; text-decoration: none; font-size: 0.85rem; }
    .btn.primary { background: #2563eb; color: #fff; }
    .btn.danger { border-color: #dc2626; color: #dc2626; }
    .btn.small { padding: 0.2rem 0.55rem; font-size: 0.75rem; }
    input.small { width: 5rem; }
    input { padding: 0.4rem; border-radius: 6px; border: 1px solid #d1d5db; }
    .create { background: #f9fafb; border-radius: 12px; padding: 1rem; margin-top: 1.5rem; display: grid; gap: 0.75rem; }
    .create h3 { margin: 0; }
    .fields { display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }
    label { display: grid; gap: 0.25rem; font-size: 0.8rem; }
    .hint { color: #6b7280; font-size: 0.8rem; }
    .success { color: #16a34a; }
    .error { color: #dc2626; }
  `,
})
export class KafkaComponent implements OnInit, OnDestroy {
  private readonly api = inject(KafkaAdminService);

  readonly kafkaUiUrl = environment.kafkaUiUrl;
  readonly topics = signal<KafkaTopic[]>([]);
  readonly groups = signal<ConsumerGroup[]>([]);
  readonly loadingTopics = signal(true);
  readonly loadingGroups = signal(true);
  readonly creating = signal(false);
  readonly autoRefresh = signal(true);
  readonly editing = signal<string | null>(null);
  readonly message = signal<string | null>(null);
  readonly messageClass = signal('');

  newName = '';
  newPartitions = 3;
  newReplicas = 3;
  newRetentionHours: number | null = null;
  editPartitions = 3;
  editRetentionHours: number | null = null;

  private timer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.loadAll();
    this.startTimer();
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  loadAll(): void {
    this.loadTopics();
    this.loadGroups();
  }

  private loadTopics(): void {
    this.api.getTopics().subscribe({
      next: (data) => {
        this.topics.set(data.filter((t) => !t.internal));
        this.loadingTopics.set(false);
      },
      error: (e) => {
        this.loadingTopics.set(false);
        this.fail('No se pudieron cargar los tópicos', e);
      },
    });
  }

  private loadGroups(): void {
    this.api.getConsumerGroups().subscribe({
      next: (data) => {
        this.groups.set(data);
        this.loadingGroups.set(false);
      },
      error: (e) => {
        this.loadingGroups.set(false);
        this.fail('No se pudieron cargar los consumer groups', e);
      },
    });
  }

  toggleAuto(): void {
    if (this.autoRefresh()) {
      this.autoRefresh.set(false);
      this.stopTimer();
    } else {
      this.autoRefresh.set(true);
      this.startTimer();
    }
  }

  private startTimer(): void {
    this.stopTimer();
    // Solo se refrescan los grupos (lag) para no pisar la edición de tópicos
    this.timer = setInterval(() => this.loadGroups(), 5000);
  }

  private stopTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  create(): void {
    this.creating.set(true);
    this.message.set(null);
    this.api
      .createTopic({
        name: this.newName.trim(),
        partitions: this.newPartitions,
        replicationFactor: this.newReplicas,
        retentionMs: this.newRetentionHours ? this.newRetentionHours * 3_600_000 : undefined,
      })
      .subscribe({
        next: () => {
          this.ok(`Tópico "${this.newName.trim()}" creado`);
          this.newName = '';
          this.newRetentionHours = null;
          this.creating.set(false);
          this.loadTopics();
        },
        error: (e) => {
          this.creating.set(false);
          this.fail('No se pudo crear el tópico', e);
        },
      });
  }

  startEdit(t: KafkaTopic): void {
    this.editing.set(t.name);
    this.editPartitions = t.partitions;
    const ms = Number(t.retentionMs);
    this.editRetentionHours = ms > 0 ? Math.max(1, Math.round(ms / 3_600_000)) : null;
  }

  cancelEdit(): void {
    this.editing.set(null);
  }

  saveEdit(t: KafkaTopic): void {
    const body: { partitions?: number; retentionMs?: number } = {};
    if (this.editPartitions > t.partitions) body.partitions = this.editPartitions;
    if (this.editRetentionHours && this.editRetentionHours * 3_600_000 !== Number(t.retentionMs)) {
      body.retentionMs = this.editRetentionHours * 3_600_000;
    }
    if (Object.keys(body).length === 0) {
      this.editing.set(null);
      return;
    }
    this.api.updateTopic(t.name, body).subscribe({
      next: () => {
        this.ok(`Tópico "${t.name}" actualizado`);
        this.editing.set(null);
        this.loadTopics();
      },
      error: (e) => this.fail('No se pudo modificar el tópico (las particiones solo pueden aumentar)', e),
    });
  }

  remove(t: KafkaTopic): void {
    if (!window.confirm(`¿Eliminar el tópico "${t.name}"? Esta acción no se puede deshacer.`)) return;
    this.api.deleteTopic(t.name).subscribe({
      next: () => {
        this.ok(`Tópico "${t.name}" eliminado`);
        this.loadTopics();
      },
      error: (e) => this.fail('No se pudo eliminar el tópico', e),
    });
  }

  formatRetention(ms: string): string {
    const v = Number(ms);
    if (!ms || Number.isNaN(v)) return '-';
    if (v < 0) return 'Ilimitada';
    const days = v / 86_400_000;
    if (days >= 1) return `${Math.round(days * 10) / 10} d`;
    const hours = v / 3_600_000;
    if (hours >= 1) return `${Math.round(hours * 10) / 10} h`;
    return `${Math.round(v / 60_000)} min`;
  }

  private ok(text: string): void {
    this.message.set(text);
    this.messageClass.set('success');
  }

  private fail(text: string, e: unknown): void {
    const detail = e instanceof HttpErrorResponse ? (e.error?.error ?? e.message) : '';
    this.message.set(detail ? `${text}: ${detail}` : text);
    this.messageClass.set('error');
  }
}
