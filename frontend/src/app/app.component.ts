import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Permit {
  id: string;
  permitNumber: string;
  permitType: string;
  applicantName: string;
  applicantEmail: string;
  siteAddress: string;
  description: string;
  feeAmountCents: number;
  feeStatus: string;
  status: string;
  documents: Array<{ id: string; docType: string; fileName: string; verified: boolean }>;
  decisions: Array<{ id: string; toStatus: string; actorEmail: string; rationale: string }>;
  notifications: Array<{ id: string; subject: string; message: string }>;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="pf-shell">
      <header class="pf-header">
        <div>
          <h1 style="margin:0;font-size:24px;">PermitFlow Digital Civic Permissions</h1>
          <p style="margin:4px 0 0;color:#475569;font-size:13px;">Permit Intake · Document Checklists · Reviewer Queues · Inspections · Decision History</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span *ngIf="statusMsg()" role="status" style="background:#ccfbf1;color:#115e59;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;">{{ statusMsg() }}</span>
          <button *ngIf="token()" type="button" class="btn-outline" (click)="logout()">Sign Out ({{ userRole() || 'STAFF' }})</button>
        </div>
      </header>

      <div *ngIf="errorMsg()" role="alert" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:10px 14px;border-radius:8px;margin-bottom:16px;font-size:13px;">
        {{ errorMsg() }}
      </div>

      <div class="pf-grid">
        <section class="card">
          <h2 style="margin-top:0;font-size:16px;">Apply for Municipal Permit</h2>
          <form (ngSubmit)="apply()">
            <select aria-label="Permit type" name="permitType" [(ngModel)]="permitType">
              <option value="BUILDING">BUILDING ($250)</option>
              <option value="ZONING">ZONING ($150)</option>
              <option value="EVENT">EVENT ($100)</option>
              <option value="UTILITY_CUT">UTILITY_CUT ($350)</option>
            </select>
            <input required aria-label="Applicant full name" name="applicantName" [(ngModel)]="applicantName" placeholder="Applicant full name" />
            <input required type="email" aria-label="Applicant email" name="applicantEmail" [(ngModel)]="applicantEmail" placeholder="Applicant email" />
            <input required aria-label="Site address" name="siteAddress" [(ngModel)]="siteAddress" placeholder="Site address" />
            <input required aria-label="Scope description" name="description" [(ngModel)]="description" placeholder="Scope description" />
            <button type="submit" class="btn" [disabled]="busy()" style="width:100%;">Submit Permit Application</button>
          </form>

          <div *ngIf="!token()" style="margin-top:16px;padding-top:14px;border-top:1px solid #e2e8f0;">
            <h3 style="margin:0 0 8px;font-size:14px;">Staff Sign-In (Reviewer / Inspector)</h3>
            <form (ngSubmit)="login()">
              <input required type="email" aria-label="Staff email" name="loginEmail" [(ngModel)]="loginEmail" placeholder="reviewer@permitflow.local" />
              <input required type="password" aria-label="Staff password" name="loginPassword" [(ngModel)]="loginPassword" placeholder="Password" />
              <button type="submit" class="btn-outline" [disabled]="busy()" style="width:100%;">Sign In</button>
            </form>
          </div>
        </section>

        <section class="card">
          <h2 style="margin-top:0;font-size:16px;">Reviewer Queue &amp; Applications ({{ permits().length }})</h2>
          <div *ngFor="let p of permits()" style="padding:12px 0;border-bottom:1px solid #f1f5f9;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <strong style="color:#0f766e;">{{ p.permitNumber }}</strong> · {{ p.permitType }} — {{ p.applicantName }}
                <div style="font-size:12px;color:#64748b;">{{ p.siteAddress }} · Fee: {{ p.feeStatus }} · Docs: {{ p.documents.length }}</div>
              </div>
              <span style="font-weight:700;font-size:12px;">{{ p.status }}</span>
            </div>

            <div *ngIf="p.status !== 'APPROVED' && p.status !== 'REJECTED'" style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;align-items:center;">
              <input type="file" [attr.aria-label]="'Upload checklist document for ' + p.permitNumber" (change)="onFileSelected(p.id, $event)" style="width:auto;margin:0;padding:4px;font-size:11px;" />
              <button *ngIf="p.feeStatus === 'UNPAID'" type="button" class="btn-outline" [disabled]="busy()" (click)="payFee(p.id)">Pay Fee</button>
              <button *ngIf="isStaff()" type="button" class="btn-outline" [disabled]="busy()" (click)="scheduleInspection(p.id)">Schedule Inspection</button>
              <button *ngIf="isStaff()" type="button" class="btn" [disabled]="busy()" (click)="approve(p.id)">Approve Permit</button>
              <button *ngIf="isStaff()" type="button" class="btn-danger" [disabled]="busy()" (click)="reject(p.id)">Reject Permit</button>
            </div>

            <div *ngIf="p.decisions.length > 0" style="margin-top:8px;font-size:11px;color:#475569;">
              Latest Decision: <strong>{{ p.decisions[0].toStatus }}</strong> — {{ p.decisions[0].rationale }}
            </div>
          </div>
        </section>
      </div>
    </main>
  `,
})
export class AppComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = 'http://127.0.0.1:14107/api';

  permits = signal<Permit[]>([]);
  token = signal<string | null>(localStorage.getItem('permitflow_token'));
  userRole = signal<string | null>(localStorage.getItem('permitflow_role'));
  statusMsg = signal('');
  errorMsg = signal('');
  busy = signal(false);

  permitType = 'BUILDING';
  applicantName = '';
  applicantEmail = 'applicant@permitflow.local';
  siteAddress = '';
  description = '';

  loginEmail = 'reviewer@permitflow.local';
  loginPassword = '';

  ngOnInit() {
    this.load();
  }

  isStaff(): boolean {
    const role = this.userRole();
    return Boolean(this.token() && (role === 'REVIEWER' || role === 'INSPECTOR'));
  }

  load() {
    this.http.get<Permit[]>(`${this.api}/permits`).subscribe({
      next: (res) => {
        this.permits.set(res);
        this.errorMsg.set('');
      },
      error: () => this.errorMsg.set('Unable to load permits from PermitFlow API'),
    });
  }

  apply() {
    if (!this.applicantName.trim() || !this.siteAddress.trim() || !this.description.trim()) {
      this.errorMsg.set('All permit application fields are required');
      return;
    }
    this.errorMsg.set('');
    this.busy.set(true);
    this.http
      .post<Permit>(`${this.api}/permits`, {
        permitType: this.permitType,
        applicantName: this.applicantName.trim(),
        applicantEmail: this.applicantEmail.trim(),
        siteAddress: this.siteAddress.trim(),
        description: this.description.trim(),
      })
      .subscribe({
        next: (p) => {
          this.statusMsg.set(`Submitted ${p.permitNumber}`);
          this.applicantName = '';
          this.siteAddress = '';
          this.description = '';
          this.busy.set(false);
          this.load();
        },
        error: (e) => {
          this.busy.set(false);
          this.errorMsg.set(e?.error?.message ?? 'Permit submission failed');
        },
      });
  }

  login() {
    this.errorMsg.set('');
    this.busy.set(true);
    this.http
      .post<{ accessToken: string; user: { role: string } }>(`${this.api}/auth/login`, {
        email: this.loginEmail.trim(),
        password: this.loginPassword,
      })
      .subscribe({
        next: (res) => {
          localStorage.setItem('permitflow_token', res.accessToken);
          localStorage.setItem('permitflow_role', res.user.role);
          this.token.set(res.accessToken);
          this.userRole.set(res.user.role);
          this.loginPassword = '';
          this.statusMsg.set(`Signed in as ${res.user.role}`);
          this.busy.set(false);
        },
        error: (e) => {
          this.busy.set(false);
          this.errorMsg.set(e?.error?.message ?? 'Invalid login credentials');
        },
      });
  }

  logout() {
    localStorage.removeItem('permitflow_token');
    localStorage.removeItem('permitflow_role');
    this.token.set(null);
    this.userRole.set(null);
    this.statusMsg.set('Signed out');
  }

  onFileSelected(permitId: string, event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('docType', 'SITE_PLAN');
    formData.append('file', file);
    this.errorMsg.set('');
    this.busy.set(true);
    this.http.post(`${this.api}/permits/${permitId}/documents`, formData).subscribe({
      next: () => {
        this.statusMsg.set(`Uploaded ${file.name}`);
        this.busy.set(false);
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.errorMsg.set(e?.error?.message ?? 'Document upload failed');
      },
    });
  }

  payFee(id: string) {
    this.errorMsg.set('');
    this.busy.set(true);
    this.http.post(`${this.api}/permits/${id}/pay`, {}).subscribe({
      next: () => {
        this.statusMsg.set('Fee paid');
        this.busy.set(false);
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.errorMsg.set(e?.error?.message ?? 'Fee payment failed');
      },
    });
  }

  scheduleInspection(id: string) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.token()}` });
    this.errorMsg.set('');
    this.busy.set(true);
    this.http
      .post(`${this.api}/permits/${id}/inspections`, { inspectorName: 'Marcus Vance', scheduledFor: '2026-12-28T10:00:00Z' }, { headers })
      .subscribe({
        next: () => {
          this.statusMsg.set('Inspection scheduled');
          this.busy.set(false);
          this.load();
        },
        error: (e) => {
          this.busy.set(false);
          this.errorMsg.set(e?.error?.message ?? 'Inspection scheduling failed');
        },
      });
  }

  approve(id: string) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.token()}` });
    this.errorMsg.set('');
    this.busy.set(true);
    this.http
      .patch(`${this.api}/permits/${id}/status`, { status: 'APPROVED', rationale: 'Approved after review & inspection' }, { headers })
      .subscribe({
        next: () => {
          this.statusMsg.set('Permit approved');
          this.busy.set(false);
          this.load();
        },
        error: (e) => {
          this.busy.set(false);
          this.errorMsg.set(e?.error?.message ?? 'Approval blocked');
        },
      });
  }

  reject(id: string) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.token()}` });
    this.errorMsg.set('');
    this.busy.set(true);
    this.http
      .patch(`${this.api}/permits/${id}/status`, { status: 'REJECTED', rationale: 'Incomplete or non-compliant submission' }, { headers })
      .subscribe({
        next: () => {
          this.statusMsg.set('Permit rejected');
          this.busy.set(false);
          this.load();
        },
        error: (e) => {
          this.busy.set(false);
          this.errorMsg.set(e?.error?.message ?? 'Rejection failed');
        },
      });
  }
}
