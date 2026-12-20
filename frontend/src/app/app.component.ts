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
    <div style="max-width:1180px;margin:0 auto;padding:24px;">
      <header style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <div>
          <h1 style="margin:0;font-size:24px;">PermitFlow Digital Civic Permissions</h1>
          <p style="margin:4px 0 0;color:#475569;font-size:13px;">Permit Intake · Document Checklists · Reviewer Queues · Inspections · Decision History</p>
        </div>
        <span *ngIf="statusMsg()" style="background:#ccfbf1;color:#115e59;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;">{{ statusMsg() }}</span>
      </header>

      <div style="display:grid;grid-template-columns:340px 1fr;gap:16px;align-items:start;">
        <section class="card">
          <h2 style="margin-top:0;font-size:16px;">Apply for Municipal Permit</h2>
          <form (ngSubmit)="apply()">
            <select name="permitType" [(ngModel)]="permitType">
              <option value="BUILDING">BUILDING ($250)</option>
              <option value="ZONING">ZONING ($150)</option>
              <option value="EVENT">EVENT ($100)</option>
              <option value="UTILITY_CUT">UTILITY_CUT ($350)</option>
            </select>
            <input required name="applicantName" [(ngModel)]="applicantName" placeholder="Applicant full name" />
            <input required name="applicantEmail" [(ngModel)]="applicantEmail" placeholder="Applicant email" />
            <input required name="siteAddress" [(ngModel)]="siteAddress" placeholder="Site address" />
            <input required name="description" [(ngModel)]="description" placeholder="Scope description" />
            <button type="submit" class="btn" style="width:100%;">Submit Permit Application</button>
          </form>

          <div *ngIf="!token()" style="margin-top:16px;padding-top:14px;border-top:1px solid #e2e8f0;">
            <h3 style="margin:0 0 8px;font-size:14px;">Reviewer Sign-In</h3>
            <button type="button" class="btn-outline" style="width:100%;" (click)="loginReviewer()">Sign In as Reviewer</button>
          </div>
        </section>

        <section class="card">
          <h2 style="margin-top:0;font-size:16px;">Reviewer Queue &amp; Applications ({{ permits().length }})</h2>
          <div *ngFor="let p of permits()" style="padding:12px 0;border-bottom:1px solid #f1f5f9;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <strong style="color:#0f766e;">{{ p.permitNumber }}</strong> · {{ p.permitType }} — {{ p.applicantName }}
                <div style="font-size:12px;color:#64748b;">{{ p.siteAddress }} · Fee: {{ p.feeStatus }} · Docs: {{ p.documents.length }}</div>
              </div>
              <span style="font-weight:700;font-size:12px;">{{ p.status }}</span>
            </div>

            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
              <button *ngIf="p.feeStatus === 'UNPAID'" class="btn-outline" (click)="payFee(p.id)">Pay Fee</button>
              <button *ngIf="token()" class="btn-outline" (click)="scheduleInspection(p.id)">Schedule Inspection</button>
              <button *ngIf="token()" class="btn" (click)="approve(p.id)">Approve Permit</button>
            </div>

            <div *ngIf="p.decisions.length > 0" style="margin-top:8px;font-size:11px;color:#475569;">
              Latest Decision: <strong>{{ p.decisions[0].toStatus }}</strong> — {{ p.decisions[0].rationale }}
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class AppComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = 'http://127.0.0.1:14107/api';

  permits = signal<Permit[]>([]);
  token = signal<string | null>(localStorage.getItem('permitflow_token'));
  statusMsg = signal('');

  permitType = 'BUILDING';
  applicantName = '';
  applicantEmail = 'applicant@permitflow.local';
  siteAddress = '';
  description = '';

  ngOnInit() {
    this.load();
  }

  load() {
    this.http.get<Permit[]>(`${this.api}/permits`).subscribe((res) => this.permits.set(res));
  }

  apply() {
    this.http
      .post<Permit>(`${this.api}/permits`, {
        permitType: this.permitType,
        applicantName: this.applicantName,
        applicantEmail: this.applicantEmail,
        siteAddress: this.siteAddress,
        description: this.description,
      })
      .subscribe((p) => {
        this.statusMsg.set(`Submitted ${p.permitNumber}`);
        this.applicantName = '';
        this.siteAddress = '';
        this.description = '';
        this.load();
      });
  }

  loginReviewer() {
    this.http
      .post<{ accessToken: string }>(`${this.api}/auth/login`, {
        email: 'reviewer@permitflow.local',
        password: 'PermitFlow!2026',
      })
      .subscribe((res) => {
        localStorage.setItem('permitflow_token', res.accessToken);
        this.token.set(res.accessToken);
        this.statusMsg.set('Reviewer signed in');
      });
  }

  payFee(id: string) {
    this.http.post(`${this.api}/permits/${id}/pay`, {}).subscribe(() => {
      this.statusMsg.set('Fee paid');
      this.load();
    });
  }

  scheduleInspection(id: string) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.token()}` });
    this.http
      .post(`${this.api}/permits/${id}/inspections`, { inspectorName: 'Marcus Vance', scheduledFor: '2026-12-28T10:00:00Z' }, { headers })
      .subscribe(() => {
        this.statusMsg.set('Inspection scheduled');
        this.load();
      });
  }

  approve(id: string) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.token()}` });
    this.http
      .patch(`${this.api}/permits/${id}/status`, { status: 'APPROVED', rationale: 'Approved after review & inspection' }, { headers })
      .subscribe({
        next: () => {
          this.statusMsg.set('Permit approved');
          this.load();
        },
        error: (e) => this.statusMsg.set(e?.error?.message ?? 'Approval blocked'),
      });
  }
}
