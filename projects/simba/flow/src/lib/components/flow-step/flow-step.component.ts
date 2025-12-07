import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges, OnInit, OnDestroy } from '@angular/core';
import { StepBuilderRegistryService } from '../../services/step-builder-registry.service';
import { FlowSelectionService } from '../../services/flow-selection.service';
import { Subscription } from 'rxjs';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { SequenceBuilder } from '../../builders/sequence/sequence.builder';
import { LogBuilder } from '../../builders/log/log.builder';
import { DelayBuilder } from '../../builders/delay/delay.builder';

@Component({
  selector: 'simba-flow-step',
  template: `
    <div class="step-card" [class.root-step]="isRoot" [class.has-errors]="hasStepErrors()" [class.selected]="isSelected" 
         cdkDrag [cdkDragData]="step" [cdkDragDisabled]="isRoot">
      <div class="step-header" *ngIf="!isRoot" [style.border-top-color]="getHeaderColor(step.type)" 
           (click)="selectStep($event)" (dblclick)="toggleCollapse()">
        <i class="material-icons drag-handle" cdkDragHandle (click)="$event.stopPropagation()">drag_indicator</i>
        <i class="material-icons toggle-btn" (click)="toggleCollapse(); $event.stopPropagation()">
          {{ isCollapsed ? 'chevron_right' : 'expand_more' }}
        </i>
        <i class="material-icons step-icon" [style.color]="getHeaderColor(step.type)">{{ getIcon(step.type) }}</i>
        <span class="step-type">{{ getLabel(step.type) }}</span>
        <span class="error-badge" *ngIf="hasStepErrors()">
          <i class="material-icons">warning</i> {{ getStepErrorCount() }}
        </span>
        <span class="repeat-badge" *ngIf="step.repeatCount && step.repeatCount > 1">
          <i class="material-icons">repeat</i> {{ step.repeatCount }}x
        </span>
        <i class="material-icons delete-btn" (click)="onDelete(); $event.stopPropagation()">close</i>
      </div>
      
      <div class="step-body" [class.root-body]="isRoot" *ngIf="isRoot || !isCollapsed">
        
        <!-- Settings Panel (shown when expanded) -->
        <div class="settings-panel" *ngIf="!isRoot">
          <div class="settings-header">
            <i class="material-icons">edit</i>
            <span>Settings</span>
          </div>
          <div class="config-row" [class.has-error]="hasError('name')">
            <label>Name:</label>
            <input [(ngModel)]="step.name" placeholder="Step Name" (click)="$event.stopPropagation()">
            <span class="error-hint" *ngIf="hasError('name')">Name is required</span>
          </div>
          <div class="config-row">
            <label>Repeat Count:</label>
            <input type="number" [(ngModel)]="step.repeatCount" min="1" placeholder="1" (click)="$event.stopPropagation()">
          </div>
          <div class="config-row">
            <label>Parameters:</label>
            <div *ngFor="let key of getParamKeys(); let i = index; trackBy: trackByIndex" class="param-row">
              <input [value]="key" (blur)="updateParamKey(key, $event)" placeholder="Key" class="param-key" (click)="$event.stopPropagation()">
              <input [value]="step.params[key]" (input)="updateParamValue(key, $event)" placeholder="Value" class="param-value" (click)="$event.stopPropagation()">
              <i class="material-icons remove-param-btn" (click)="removeParam(key); $event.stopPropagation()">close</i>
            </div>
            <button (click)="addParam(); $event.stopPropagation()" class="add-param-btn"><i class="material-icons">add</i> Add Param</button>
          </div>
        </div>

        <div class="config-row" *ngIf="step.type === 'log'" [class.has-error]="hasError('message')">
          <label>Message:</label>
          <input [(ngModel)]="step.message" placeholder="Log message" (click)="$event.stopPropagation()">
          <span class="error-hint" *ngIf="hasError('message')">Message is required</span>
        </div>
        <div class="config-row" *ngIf="step.type === 'delay'" [class.has-error]="hasError('delay')">
          <label>Delay (ms):</label>
          <input type="number" [(ngModel)]="step.ms" (click)="$event.stopPropagation()">
          <span class="error-hint" *ngIf="hasError('delay')">Delay must be non-negative</span>
        </div>

        <!-- Nested Sequence -->
        <div *ngIf="step.type === 'sequence'" class="sequence-container">
          <div class="sequence-drop-list"
               cdkDropList
               [cdkDropListData]="step.steps"
               (cdkDropListDropped)="drop($event)">
            <simba-flow-step *ngFor="let childStep of step.steps; let i = index"
                             [step]="childStep"
                             [stepIndex]="i"
                             [validationErrors]="validationErrors"
                             (delete)="deleteChild(i)"
                             (selected)="onChildSelected($event)">
            </simba-flow-step>
          </div>
          <div class="add-step-container">
             <button class="add-step-btn" (click)="toggleAddMenu(); $event.stopPropagation()" title="Add Step">
               <i class="material-icons">add</i>
             </button>
             <div class="add-step-menu" *ngIf="showAddMenu">
               <div class="menu-item" *ngFor="let b of builders" (click)="addStep(b.type); $event.stopPropagation()">
                 <i class="material-icons menu-icon">{{ b.icon }}</i>
                 <span class="menu-label">{{ b.label }}</span>
               </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .step-card {
      border: 1px solid #ddd;
      border-radius: 8px;
      background: #fff;
      margin-bottom: 8px; /* Reduced from 12px */
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      transition: box-shadow 0.2s;
      max-width: 600px; /* Shorten width */
      margin-left: auto;
      margin-right: auto;
    }
    .step-card:hover {
      box-shadow: 0 4px 8px rgba(0,0,0,0.15);
    }
    .step-card.has-errors {
      border-color: #f44336;
      box-shadow: 0 0 0 2px rgba(244,67,54,0.3);
    }
    .step-card.selected {
      box-shadow: 0 4px 12px rgba(33,150,243,0.4), -2px 0 8px rgba(33,150,243,0.2), 2px 0 8px rgba(33,150,243,0.2);
    }
    .root-step {
      border: none;
      box-shadow: none;
      background: transparent;
      margin-bottom: 0;
    }
    .root-step:hover {
      box-shadow: none;
    }
    .error-badge {
      background: #ff5722;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 0.8em;
      margin-right: 8px;
      display: flex;
      align-items: center;
      gap: 4px;
      animation: pulse 1s infinite;
    }
    .error-badge .material-icons {
      font-size: 14px;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
    .step-header {
      display: flex;
      align-items: center;
      background: #f8f9fa;
      color: #333;
      padding: 8px 12px; /* Reduced padding */
      border-radius: 8px 8px 0 0;
      border-top: 4px solid;
      font-weight: 500;
      cursor: pointer;
    }
    .drag-handle {
      cursor: move;
      margin-right: 8px;
      opacity: 0.6;
      font-size: 20px;
      color: #666;
    }
    .toggle-btn {
      background: none;
      border: none;
      color: #666;
      cursor: pointer;
      font-size: 20px;
      margin-right: 4px;
    }
    .step-icon {
      font-size: 20px;
      margin-right: 8px;
    }
    .step-type {
      font-weight: 600;
      flex-grow: 1;
      color: #333;
    }
    .repeat-badge {
      background: rgba(0,0,0,0.1);
      color: #666;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 0.85em;
      margin-right: 8px;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .repeat-badge .material-icons {
      font-size: 16px;
    }
    .delete-btn {
      background: rgba(0,0,0,0.1);
      border: none;
      color: #666;
      cursor: pointer;
      font-size: 20px;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      transition: background 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .delete-btn:hover {
      background: rgba(244,67,54,0.2);
      color: #f44336;
    }
    .settings-btn {
      background: none;
      border: none;
      color: white;
      cursor: pointer;
      font-size: 1.2em;
      margin-right: 8px;
      opacity: 0.8;
      transition: opacity 0.2s;
    }
    .settings-btn:hover {
      opacity: 1;
    }
    .settings-panel {
      background: #f8f9fa;
      border: 1px solid #e9ecef;
      border-radius: 4px;
      padding: 12px;
      margin-bottom: 12px;
    }
    .settings-header {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 600;
      color: #333;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid #e9ecef;
    }
    .settings-header .material-icons {
      font-size: 18px;
      color: #666;
    }
    .step-body {
      padding: 8px 12px; /* Reduced padding */
    }
    .root-body {
      padding: 0;
    }
    .config-row {
      margin-bottom: 10px;
    }
    .config-row label {
      display: block;
      font-size: 0.9em;
      color: #555;
      margin-bottom: 4px;
      font-weight: 500;
    }
    .config-row input {
      width: 100%;
      padding: 8px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 0.95em;
      transition: border-color 0.2s;
    }
    .config-row input:focus {
      outline: none;
      border-color: #667eea;
    }
    .config-row.has-error input {
      border-color: #f44336;
      background: #fff8f8;
    }
    .error-hint {
      display: block;
      color: #f44336;
      font-size: 0.8em;
      margin-top: 4px;
    }
    .sequence-container {
      border-left: 3px solid #e0e0e0;
      padding-left: 12px;
      margin-top: 8px;
    }
    .sequence-drop-list {
      min-height: 30px;
    }
    .empty-placeholder {
      padding: 16px;
      color: #999;
      text-align: center;
      border: 2px dashed #ddd;
      border-radius: 4px;
      background: #fafafa;
    }
    .add-step-container {
      margin-top: 8px;
      position: relative;
      display: inline-block;
    }
    .add-step-btn {
      width: 32px;
      height: 32px;
      padding: 0;
      background: #4CAF50;
      color: white;
      border: none;
      border-radius: 50%;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    .add-step-btn .material-icons {
      font-size: 20px;
    }
    .add-step-btn:hover {
      background: #43A047;
      transform: scale(1.1);
    }
    .add-step-menu {
      position: absolute;
      top: 100%;
      left: 0;
      min-width: 180px;
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.2);
      z-index: 100;
      margin-top: 8px;
      overflow: hidden;
    }
    .menu-item {
      padding: 10px 14px;
      cursor: pointer;
      display: flex;
      align-items: center;
      transition: background 0.2s;
      white-space: nowrap;
    }
    .menu-item:hover {
      background: #f0f0f0;
    }
    .menu-icon {
      margin-right: 10px;
      font-size: 20px;
      color: #666;
    }
    .menu-label {
      font-weight: 500;
      color: #333;
      font-size: 14px;
    }
    .param-row {
      display: flex;
      gap: 8px;
      margin-bottom: 4px;
    }
    .param-key, .param-value {
      flex: 1;
      padding: 4px;
      border: 1px solid #ddd;
      border-radius: 3px;
    }
    .remove-param-btn {
      background: none;
      border: none;
      color: #ff4444;
      cursor: pointer;
      font-size: 18px;
    }
    .add-param-btn {
      font-size: 0.85em;
      padding: 4px 8px;
      background: #eee;
      border: 1px solid #ccc;
      border-radius: 3px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .add-param-btn .material-icons {
      font-size: 16px;
    }
    .add-param-btn {
      font-size: 0.8em;
      padding: 2px 8px;
      background: #eee;
      border: 1px solid #ccc;
      border-radius: 3px;
      cursor: pointer;
    }
  `]
})
export class FlowStepComponent implements OnChanges, OnInit, OnDestroy {
  private static stepCounters: { [type: string]: number } = {};

  @Input() step: any;
  @Input() isRoot = false;
  @Input() stepIndex = -1;
  @Input() validationErrors: { path: string; message: string }[] = [];
  @Output() delete = new EventEmitter<void>();
  @Output() selected = new EventEmitter<number>();

  isCollapsed = true;
  showAddMenu = false;
  isSelected = false;
  selectedChildIndex = -1;

  private selectionSub: Subscription | undefined;

  constructor(
    private registry: StepBuilderRegistryService,
    private selectionService: FlowSelectionService,
    sequence: SequenceBuilder,
    log: LogBuilder,
    delay: DelayBuilder
  ) {
    // Register builders when component is created
    registry.register(sequence);
    registry.register(log);
    registry.register(delay);
  }

  ngOnInit() {
    this.selectionSub = this.selectionService.selection$.subscribe(selectedStep => {
      this.isSelected = (selectedStep === this.step);
    });
  }

  ngOnDestroy() {
    if (this.selectionSub) {
      this.selectionSub.unsubscribe();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Auto-expand step if it has validation errors
    if (changes['validationErrors'] && this.validationErrors?.length > 0) {
      if (this.hasStepErrors()) {
        this.isCollapsed = false;
      }
    }
  }

  get builders() {
    return this.registry.getAll().sort((a, b) => a.label.localeCompare(b.label));
  }

  getLabel(type: string): string {
    return this.step.name || this.registry.get(type)?.label || type;
  }

  getIcon(type: string): string {
    return this.registry.get(type)?.icon || '📦';
  }

  getHeaderColor(type: string): string {
    return this.registry.get(type)?.headerColor || '#999';
  }

  hasError(field: string): boolean {
    if (!this.validationErrors || this.validationErrors.length === 0) return false;
    const stepName = this.step.name || 'root';
    return this.validationErrors.some(e =>
      e.path.includes(stepName) && e.message.toLowerCase().includes(field.toLowerCase())
    );
  }

  hasStepErrors(): boolean {
    if (!this.validationErrors || this.validationErrors.length === 0) return false;
    const stepName = this.step.name || 'root';
    return this.validationErrors.some(e => e.path.includes(stepName));
  }

  getStepErrorCount(): number {
    if (!this.validationErrors || this.validationErrors.length === 0) return 0;
    const stepName = this.step.name || 'root';
    return this.validationErrors.filter(e => e.path.includes(stepName)).length;
  }

  toggleCollapse() {
    this.isCollapsed = !this.isCollapsed;
  }

  onDelete() {
    this.delete.emit();
  }

  drop(event: CdkDragDrop<any[]>) {
    moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
  }

  deleteChild(index: number) {
    if (this.step.steps) {
      this.step.steps.splice(index, 1);
    }
  }

  addStep(type: string) {
    const builder = this.registry.get(type);
    if (builder && this.step.steps) {
      // Get next instance number for this type
      if (!FlowStepComponent.stepCounters[type]) {
        FlowStepComponent.stepCounters[type] = 0;
      }
      FlowStepComponent.stepCounters[type]++;

      const config = builder.createDefaultConfig();
      config.name = `${type}-${FlowStepComponent.stepCounters[type]}`;

      // Insert after selected child, or at end if no selection
      if (this.selectedChildIndex >= 0 && this.selectedChildIndex < this.step.steps.length) {
        this.step.steps.splice(this.selectedChildIndex + 1, 0, config);
        this.selectedChildIndex = -1; // Clear selection after insert
      } else {
        this.step.steps.push(config);
      }
    }
    this.showAddMenu = false;
  }

  selectStep(event: Event) {
    event.stopPropagation();
    this.selectionService.select(this.step);
    this.selected.emit(this.stepIndex);
  }

  onChildSelected(childIndex: number) {
    // Deselect all children first
    this.selectedChildIndex = childIndex;
  }

  toggleAddMenu() {
    this.showAddMenu = !this.showAddMenu;
  }

  addParam() {
    if (!this.step.params) {
      this.step.params = {};
    }
    const newKey = `param${Object.keys(this.step.params).length + 1}`;
    this.step.params[newKey] = '';
  }

  removeParam(key: any) {
    if (this.step.params) {
      delete this.step.params[key];
    }
  }

  updateParamKey(oldKey: any, event: any) {
    const newKey = event.target.value;
    if (newKey && newKey !== oldKey && this.step.params) {
      this.step.params[newKey] = this.step.params[oldKey];
      delete this.step.params[oldKey];
    }
  }

  updateParamValue(key: string, event: any) {
    if (this.step.params) {
      this.step.params[key] = event.target.value;
    }
  }

  getParamKeys(): string[] {
    return this.step.params ? Object.keys(this.step.params) : [];
  }

  trackByIndex(index: number): number {
    return index;
  }
}
