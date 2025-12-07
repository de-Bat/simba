import { Component } from '@angular/core';
import { StepBuilderRegistryService } from '../../services/step-builder-registry.service';

@Component({
  selector: 'simba-flow-builder',
  template: `
    <div class="flow-builder">
      <div class="toolbar">
        <div class="toolbar-left">
          <i class="material-icons toolbar-icon">build</i>
          <input class="flow-name-input" [(ngModel)]="flowName" placeholder="Flow Name">
        </div>
        <div class="toolbar-actions">
          <button (click)="exportFlow()" title="Export JSON">
            <i class="material-icons">download</i>
            <span class="btn-text">Export</span>
          </button>
          <button (click)="importFlow()" title="Import JSON">
            <i class="material-icons">upload</i>
            <span class="btn-text">Import</span>
          </button>
          <button (click)="clear()" title="Clear">
            <i class="material-icons">delete</i>
            <span class="btn-text">Clear</span>
          </button>
        </div>
      </div>

      <div class="main-area">
        <div class="canvas">
          <simba-flow-step [step]="rootSequence" [isRoot]="true" [validationErrors]="validationErrors" (delete)="clear()"></simba-flow-step>
        </div>
        
        <div class="side-panel">
          <div class="panel-tabs">
            <button [class.active]="sideView === 'json'" (click)="sideView = 'json'">
              <i class="material-icons">code</i> JSON
            </button>
            <button [class.active]="sideView === 'preview'" (click)="sideView = 'preview'">
              <i class="material-icons">preview</i> Preview
            </button>
          </div>
          <div class="panel-content">
            <textarea *ngIf="sideView === 'json'" [value]="flowJson" readonly></textarea>
            <div *ngIf="sideView === 'preview'" class="mini-preview">
              <simba-flow-viewer [flowConfig]="getFlowSnapshot()"></simba-flow-viewer>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Validation Toast Popup -->
      <div class="validation-toast" *ngIf="showValidationToast" [class.show]="showValidationToast">
        <i class="material-icons toast-icon">error</i>
        <span class="toast-message">{{ validationErrors.length }} validation error(s) found. Check highlighted fields.</span>
        <i class="material-icons toast-close" (click)="showValidationToast = false">close</i>
      </div>
    </div>
  `,
  styles: [`
    .flow-builder {
      display: flex;
      flex-direction: column;
      height: 100%;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 20px;
      background: #4a5568;
      color: white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .toolbar-icon {
      font-size: 28px;
    }
    .flow-name-input {
      padding: 8px 12px;
      border: none;
      border-radius: 4px;
      background: rgba(255,255,255,0.2);
      color: white;
      font-size: 1.1em;
      font-weight: 500;
      min-width: 200px;
    }
    .flow-name-input::placeholder {
      color: rgba(255,255,255,0.6);
    }
    .flow-name-input:focus {
      outline: none;
      background: rgba(255,255,255,0.3);
    }
    .toolbar-actions {
      display: flex;
      gap: 8px;
    }
    .toolbar button {
      padding: 8px 12px;
      cursor: pointer;
      background: rgba(255,255,255,0.2);
      border: 1px solid rgba(255,255,255,0.3);
      color: white;
      border-radius: 6px;
      font-weight: 500;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .toolbar button .material-icons {
      font-size: 18px;
    }
    .toolbar button:hover {
      background: rgba(255,255,255,0.3);
      transform: translateY(-1px);
    }
    .main-area {
      display: flex;
      flex: 1;
      padding: 20px;
      gap: 20px;
      background: #f5f5f5;
      overflow: hidden;
    }
    .canvas {
      flex: 2;
      overflow-y: auto;
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .side-panel {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      overflow: hidden;
    }
    .panel-tabs {
      display: flex;
      border-bottom: 1px solid #e0e0e0;
    }
    .panel-tabs button {
      flex: 1;
      padding: 12px;
      border: none;
      background: #f5f5f5;
      cursor: pointer;
      font-weight: 500;
      color: #666;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.2s;
    }
    .panel-tabs button .material-icons {
      font-size: 18px;
    }
    .panel-tabs button:hover {
      background: #e8e8e8;
    }
    .panel-tabs button.active {
      background: white;
      color: #333;
      border-bottom: 2px solid #4a5568;
    }
    .panel-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .panel-content textarea {
      flex: 1;
      width: 100%;
      font-family: 'Courier New', monospace;
      font-size: 0.85em;
      padding: 12px;
      border: none;
      resize: none;
      background: #fafafa;
    }
    .mini-preview {
      flex: 1;
      overflow: auto;
      padding: 10px;
    }
    .mini-preview simba-flow-viewer {
      transform: scale(0.8);
      transform-origin: top left;
    }
    .validation-toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #f44336;
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      gap: 12px;
      z-index: 1000;
      animation: slideUp 0.3s ease;
    }
    @keyframes slideUp {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    }
    .toast-icon {
      font-size: 24px;
    }
    .toast-message {
      font-weight: 500;
    }
    .toast-close {
      cursor: pointer;
      opacity: 0.8;
      margin-left: 8px;
    }
    .toast-close:hover {
      opacity: 1;
    }
  `]
})
export class FlowBuilderComponent {
  flowName = '';
  sideView: 'json' | 'preview' = 'preview';
  showValidationToast = false;
  validationErrors: { path: string; message: string }[] = [];

  rootSequence: any = {
    type: 'sequence',
    name: '',
    repeatCount: 1,
    steps: []
  };

  constructor(private registry: StepBuilderRegistryService) { }

  get flowJson(): string {
    return JSON.stringify(this.rootSequence, null, 2);
  }

  getFlowSnapshot(): any {
    // Return a deep copy to trigger change detection in flow-viewer
    return JSON.parse(JSON.stringify(this.rootSequence));
  }

  exportFlow() {
    // Validate first
    this.validationErrors = this.validateFlow(this.rootSequence, 'root');

    if (this.validationErrors.length > 0) {
      this.showValidationToast = true;
      // Auto-dismiss after 5 seconds
      setTimeout(() => this.showValidationToast = false, 5000);
      return;
    }

    const exportData = {
      ...this.rootSequence,
      name: this.flowName || 'Untitled Flow'
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (this.flowName || 'flow') + '.json';
    a.click();
    window.URL.revokeObjectURL(url);
  }

  private validateFlow(step: any, path: string): { path: string; message: string }[] {
    const errors: { path: string; message: string }[] = [];
    const stepPath = step.name || path;

    // Check required fields
    if (!step.type) {
      errors.push({ path: stepPath, message: 'Step type is required' });
    }

    // Type-specific validations
    if (step.type === 'log') {
      if (!step.message || step.message.trim() === '') {
        errors.push({ path: stepPath, message: 'Log message is required' });
      }
    }

    if (step.type === 'delay') {
      if (step.ms === undefined || step.ms === null || step.ms < 0) {
        errors.push({ path: stepPath, message: 'Delay must be a non-negative number' });
      }
    }

    if (step.type === 'sequence' && step.steps && step.steps.length > 0) {
      // Recursively validate child steps
      step.steps.forEach((childStep: any, index: number) => {
        const childPath = childStep.name || `${stepPath} > Step ${index + 1}`;
        errors.push(...this.validateFlow(childStep, childPath));
      });
    }

    return errors;
  }

  importFlow() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event: any) => {
        try {
          let imported = JSON.parse(event.target.result);

          if (imported.type !== 'sequence') {
            imported = {
              type: 'sequence',
              name: imported.name || 'Root Sequence',
              repeatCount: 1,
              steps: [imported]
            };
          }

          this.flowName = imported.name || '';
          this.rootSequence = imported;
        } catch (err) {
          alert('Invalid JSON');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  clear() {
    this.flowName = '';
    this.validationErrors = [];
    this.rootSequence = { type: 'sequence', name: '', repeatCount: 1, steps: [] };
  }
}
