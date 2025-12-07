import { Component, Input, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef, NgZone } from '@angular/core';
import { FlowService } from '../../flow.service';
import { FlowEvent } from '../../models/flow-event.interface';
import { Subscription } from 'rxjs';

interface FlowProgress {
  currentStep: string;
  currentStepIndex: number;
  totalSteps: number;
  sequenceIteration: number;
  totalIterations: number;
  percentComplete: number;
  estimatedEndTime: Date | null;
  executionStartTime: Date | null;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error';
  error?: any;
}

interface LoadedFlow {
  id: string;
  name: string;
  config: any;
}

@Component({
  selector: 'simba-flow-runner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flow-runner" [class.compact]="compact">
      <div class="header">
        <h3 *ngIf="!compact">🚀 Flow Runner</h3>
        <span class="status-badge" 
              [class.idle]="progress.status === 'idle'"
              [class.running]="progress.status === 'running'"
              [class.completed]="progress.status === 'completed'"
              [class.error]="progress.status === 'error'"
              [class.paused]="progress.status === 'paused'">
          {{ progress.status === 'paused' ? 'PAUSED' : progress.status }}
        </span>
      </div>

      <!-- Flow Selector & Controls -->
      <div class="flow-mgmt" *ngIf="loadedFlows.length > 0 && !compact">
        <select [ngModel]="selectedFlowId" (ngModelChange)="switchFlow($event)" [disabled]="isRunning()">
           <option *ngFor="let f of loadedFlows" [value]="f.id">{{ f.name }}</option>
        </select>
        <button class="icon-btn" (click)="removeCurrentFlow()" [disabled]="isRunning()" title="Remove Flow">
          <i class="material-icons">delete</i>
        </button>
      </div>

      <!-- File Upload Section -->
      <div class="upload-section" *ngIf="loadedFlows.length === 0 || !compact">
        <label class="file-upload-label" [class.compact]="compact">
          <input type="file" accept=".json" (change)="onFileSelected($event)" multiple hidden>
          <span class="upload-icon">📁</span>
          <span *ngIf="!compact">Load Flow(s)</span>
        </label>
      </div>

      <!-- Flow Info -->
      <div class="flow-info" *ngIf="flowConfig">
        <div class="flow-name">
          <strong>{{ getFlowName() }}</strong>
        </div>
        <button class="close-btn" (click)="clearFlow()" *ngIf="!compact" title="Close Flow">×</button>
      </div>

      <!-- Progress Section -->
      <div class="progress-section" *ngIf="flowConfig">
        <div class="progress-bar-container">
          <div class="progress-bar" [style.width.%]="progress.percentComplete"></div>
          <span class="progress-text">{{ progress.percentComplete.toFixed(0) }}%</span>
        </div>

        <!-- Current Step Info -->
        <div class="step-info" *ngIf="!compact">
          <div class="info-row">
            <span class="label">Current Step:</span>
            <span class="value">{{ progress.currentStep || 'N/A' }}</span>
          </div>
          <div class="info-row" *ngIf="progress.currentStepIndex > 0">
            <span class="label">Progress:</span>
            <span class="value">{{ progress.currentStepIndex }} / {{ progress.totalSteps }}</span>
          </div>
          <div class="info-row" *ngIf="progress.sequenceIteration > 1">
            <span class="label">Iteration:</span>
            <span class="value">{{ progress.sequenceIteration }}</span>
          </div>
        </div>

        <!-- Compact Step Info -->
        <div class="compact-step-info" *ngIf="compact && progress.currentStep">
          <div class="compact-row">{{ progress.currentStep }}</div>
          <div class="compact-row" *ngIf="progress.currentStepIndex > 0">
            Step {{ progress.currentStepIndex }}/{{ progress.totalSteps }}
          </div>
        </div>

        <!-- Time Estimates -->
        <div class="time-info" *ngIf="!compact && progress.estimatedEndTime">
          <div class="info-row">
            <span class="label">Est. Completion:</span>
            <span class="value">{{ formatTime(progress.estimatedEndTime) }}</span>
          </div>
          <div class="info-row" *ngIf="progress.executionStartTime">
            <span class="label">Elapsed:</span>
            <span class="value">{{ getElapsedTime() }}</span>
          </div>
        </div>

        <!-- Error Display -->
        <div class="error-display" *ngIf="progress.error">
          <strong>Error:</strong>
          <div class="error-message">{{ progress.error?.message || progress.error }}</div>
        </div>

        <!-- Controls -->
        <div class="controls" [class.compact]="compact">
          <button class="btn btn-primary" 
                  (click)="runFlow()" 
                  [disabled]="isRunning()"
                  *ngIf="isNotRunning()">
            <span *ngIf="!compact">▶ Run</span>
            <span *ngIf="compact">▶</span>
          </button>
          <button class="btn btn-secondary" 
                  (click)="stopFlow()" 
                  [disabled]="isNotRunning()"
                  *ngIf="isRunning()">
            <span *ngIf="!compact">⏹ Stop</span>
            <span *ngIf="compact">⏹</span>
          </button>
           <button class="btn btn-warning" 
                  (click)="togglePause()" 
                  [disabled]="isIdle()"
                  *ngIf="isRunning() || isPaused()">
            <span *ngIf="!compact">{{ isPaused() ? '▶ Resume' : '⏸ Pause' }}</span>
            <span *ngIf="compact">{{ isPaused() ? '▶' : '⏸' }}</span>
          </button>
          <button class="btn btn-tertiary" 
                  (click)="resetProgress()" 
                  [disabled]="isRunning()"
                  *ngIf="!compact && isNotIdle()">
            Reset
          </button>
        </div>

         <!-- Context Viewer -->
        <div class="context-actions" *ngIf="!compact && isNotIdle()">
          <button (click)="showContext = !showContext" class="text-btn">
            {{ showContext ? 'Hide Context' : 'Show Context' }}
          </button>
        </div>
        <div class="context-viewer" *ngIf="showContext && !compact">
           <div class="context-header">
             <strong>Current Context</strong>
             <button (click)="copyContext()" title="Copy JSON"><i class="material-icons">content_copy</i></button>
           </div>
           <pre>{{ getContextJson() }}</pre>
        </div>
      </div>

      <!-- Flow Visualization -->
      <div class="visualizer-section" *ngIf="flowConfig && !compact">
        <simba-flow-viewer 
          [flowConfig]="flowConfig" 
          [compact]="true"
          [activeStepConfig]="currentStepConfig"
          [currentIteration]="progress.sequenceIteration"
          [totalIterations]="progress.totalIterations">
        </simba-flow-viewer>
      </div>

      <!-- Event Log -->
      <div class="event-log" *ngIf="!compact && showEventLog && events.length > 0">
        <div class="log-header">
          <strong>Event Log</strong>
          <button class="toggle-log-btn" (click)="showEventLog = !showEventLog">
            {{ showEventLog ? '▼' : '▶' }}
          </button>
        </div>
        <div class="log-content">
          <div class="log-entry" *ngFor="let event of events">
            <span class="log-time">{{ formatEventTime(event.timestamp) }}</span>
            <span class="log-type"
                  [class.stepStart]="event.type === 'stepStart'"
                  [class.stepEnd]="event.type === 'stepEnd'"
                  [class.flowStart]="event.type === 'flowStart'"
                  [class.flowEnd]="event.type === 'flowEnd'">{{ event.type }}</span>
            <span class="log-step">{{ event.stepType }}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .flow-runner {
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .flow-runner.compact {
      padding: 12px;
      max-width: 300px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 2px solid #f0f0f0;
    }
    .compact .header {
      margin-bottom: 8px;
      padding-bottom: 8px;
    }
    .header h3 {
      margin: 0;
      color: #333;
      font-size: 1.3em;
    }
    .status-badge {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 0.75em;
      font-weight: 600;
      text-transform: uppercase;
    }
    .status-badge.idle {
      background: #e0e0e0;
      color: #666;
    }
    .status-badge.running {
      background: #4CAF50;
      color: white;
      animation: pulse 2s infinite;
    }
    .status-badge.completed {
      background: #2196F3;
      color: white;
    }
    .status-badge.error {
      background: #f44336;
      color: white;
    }
    .status-badge.paused {
        background: #FF9800;
        color: white;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
    .upload-section {
      text-align: center;
      padding: 40px 20px;
      border: 2px dashed #ccc;
      border-radius: 8px;
      background: #fafafa;
      transition: all 0.3s;
    }
    .compact .upload-section {
      padding: 20px 10px;
    }
    .upload-section:hover {
      border-color: #667eea;
      background: #f0f0ff;
    }
    .file-upload-label {
      cursor: pointer;
      display: inline-block;
      padding: 12px 24px;
      background: #667eea;
      color: white;
      border-radius: 6px;
      font-weight: 500;
      transition: background 0.2s;
    }
    .file-upload-label.compact {
      padding: 8px 16px;
      font-size: 0.9em;
    }
    .file-upload-label:hover {
      background: #5568d3;
    }
    .upload-icon {
      font-size: 1.5em;
      margin-right: 8px;
    }
    .file-info {
      margin-top: 12px;
      color: #666;
    }
    .file-name {
      font-weight: 500;
      color: #333;
    }
    .flow-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      background: #f0f0ff;
      border-radius: 6px;
      margin-bottom: 16px;
    }
    .compact .flow-info {
      margin-bottom: 8px;
      padding: 8px;
    }
    .flow-name {
      color: #333;
    }
    .close-btn {
      background: none;
      border: none;
      font-size: 1.5em;
      color: #999;
      cursor: pointer;
      transition: color 0.2s;
    }
    .close-btn:hover {
      color: #333;
    }
    .progress-section {
      margin-top: 16px;
    }
    .progress-bar-container {
      position: relative;
      height: 30px;
      background: #e0e0e0;
      border-radius: 15px;
      overflow: hidden;
      margin-bottom: 16px;
    }
    .compact .progress-bar-container {
      height: 20px;
      margin-bottom: 8px;
    }
    .progress-bar {
      height: 100%;
      background: #4CAF50;
      transition: width 0.5s ease;
      border-radius: 15px;
    }
    .progress-text {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-weight: 600;
      color: #333;
      font-size: 0.85em;
    }
    .compact .progress-text {
      font-size: 0.75em;
    }
    .step-info, .time-info {
      background: #f9f9f9;
      padding: 12px;
      border-radius: 6px;
      margin-bottom: 12px;
    }
    .compact-step-info {
      margin-bottom: 8px;
      font-size: 0.85em;
    }
    .compact-row {
      padding: 2px 0;
      color: #555;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      border-bottom: 1px solid #eee;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .label {
      color: #666;
      font-size: 0.9em;
    }
    .value {
      font-weight: 600;
      color: #2196F3;
    }
    .error-display {
      background: #ffebee;
      border: 1px solid #f44336;
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 12px;
      color: #c62828;
    }
    .error-message {
      margin-top: 4px;
      font-size: 0.9em;
    }
    .controls {
      display: flex;
      gap: 8px;
      justify-content: center;
    }
    .controls.compact {
      gap: 4px;
    }
    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 6px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
      font-size: 0.95em;
    }
    .compact .btn {
      padding: 6px 12px;
      font-size: 0.85em;
    }
    .btn-primary {
      background: #4CAF50;
      color: white;
    }
    .btn-primary:hover:not(:disabled) {
      background: #45a049;
      transform: translateY(-1px);
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    .btn-secondary {
      background: #f44336;
      color: white;
    }
    .btn-secondary:hover:not(:disabled) {
      background: #da190b;
    }
    .btn-tertiary {
      background: #9E9E9E;
      color: white;
    }
    .btn-tertiary:hover:not(:disabled) {
      background: #757575;
    }
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .event-log {
      margin-top: 16px;
      border-top: 1px solid #ddd;
      padding-top: 12px;
    }
    .log-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    .toggle-log-btn {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 0.9em;
    }
    .log-content {
      max-height: 200px;
      overflow-y: auto;
      font-family: monospace;
      font-size: 0.85em;
    }
    .log-entry {
      padding: 4px 8px;
      border-bottom: 1px solid #eee;
      display: flex;
      gap: 8px;
    }
    .log-time {
      color: #999;
      min-width: 60px;
    }
    .log-type {
      min-width: 80px;
      font-weight: 600;
    }
    .log-type.stepStart {
      color: #4CAF50;
    }
    .log-type.stepEnd {
      color: #2196F3;
    }
    .log-type.flowStart {
      color: #FF9800;
    }
    .log-type.flowEnd {
      color: #9C27B0;
    }
    .log-step {
      color: #333;
    }
    .visualizer-section {
      margin-top: 20px;
      border-top: 1px solid #eee;
      padding-top: 20px;
      overflow: auto;
      max-height: 500px;
    }
    .flow-mgmt {
      display: flex;
      gap: 8px;
      margin-bottom: 12px;
    }
    .flow-mgmt select {
      flex: 1;
      padding: 8px;
      border-radius: 4px;
      border: 1px solid #ddd;
    }
    .icon-btn {
      background: none;
      border: none;
      cursor: pointer;
      color: #666;
    }
    .icon-btn:hover {
      color: #f44336;
    }
    .btn-warning {
      background: #FF9800;
      color: white;
    }
    .btn-warning:hover:not(:disabled) {
      background: #F57C00;
    }
    .context-actions {
      text-align: center;
      margin-top: 8px;
    }
    .text-btn {
      background: none;
      border: none;
      color: #2196F3;
      cursor: pointer;
      text-decoration: underline;
      font-size: 0.9em;
    }
    .context-viewer {
      margin-top: 8px;
      background: #2d2d2d;
      color: #f8f8f2;
      border-radius: 6px;
      padding: 12px;
      font-family: monospace;
      font-size: 0.85em;
      position: relative;
    }
    .context-header {
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid #444;
      padding-bottom: 8px;
      margin-bottom: 8px;
    }
    .context-viewer pre {
      margin: 0;
      white-space: pre-wrap;
      max-height: 200px;
      overflow-y: auto;
    }
    .context-viewer button {
      background: transparent;
      border: none;
      color: white;
      cursor: pointer;
    }
  `]
})
export class FlowRunnerComponent implements OnDestroy {
  @Input() compact = false;
  @Input() showEventLog = false;

  flowConfig: any = null;
  fileName = '';
  events: FlowEvent[] = [];
  currentStepConfig: any = null;

  loadedFlows: LoadedFlow[] = [];
  selectedFlowId = '';

  showContext = false;
  currentContext: any = {};

  private pauseResolver: (() => void) | null = null;
  private isPausedState = false;

  progress: FlowProgress = {
    currentStep: '',
    currentStepIndex: 0,
    totalSteps: 0,
    sequenceIteration: 1,
    totalIterations: 1,
    percentComplete: 0,
    estimatedEndTime: null,
    executionStartTime: null,
    status: 'idle'
  };

  private eventSubscription?: Subscription;
  private stepsCompleted = 0;
  private avgStepDuration = 0;
  private updatePending = false;
  private timerInterval: any;

  constructor(
    private flowService: FlowService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) { }

  ngOnDestroy(): void {
    this.eventSubscription?.unsubscribe();
  }

  onFileSelected(event: any): void {
    const files = event.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file: any) => {
        const reader = new FileReader();
        reader.onload = (e: any) => {
          try {
            const config = JSON.parse(e.target.result);
            const flow: LoadedFlow = {
              id: Math.random().toString(36).substr(2, 9),
              name: config.name || file.name,
              config
            };
            this.loadedFlows.push(flow);
            if (!this.flowConfig) {
              this.selectFlow(flow.id);
            }
            this.cdr.markForCheck();
          } catch (error) {
            console.error('Invalid JSON file', file.name);
          }
        };
        reader.readAsText(file);
      });
    }
  }

  selectFlow(id: string) {
    const flow = this.loadedFlows.find(f => f.id === id);
    if (flow) {
      this.selectedFlowId = id;
      this.flowConfig = flow.config;
      this.fileName = flow.name;
      this.resetProgress();
      this.cdr.markForCheck();
    }
  }

  switchFlow(id: string) {
    this.selectFlow(id);
  }

  removeCurrentFlow() {
    this.loadedFlows = this.loadedFlows.filter(f => f.id !== this.selectedFlowId);
    if (this.loadedFlows.length > 0) {
      this.selectFlow(this.loadedFlows[0].id);
    } else {
      this.clearFlow();
    }
  }

  clearFlow(): void {
    this.flowConfig = null;
    this.fileName = '';
    this.selectedFlowId = '';
    this.loadedFlows = [];
    this.currentStepConfig = null;
    this.resetProgress();
    this.cdr.markForCheck();
  }

  getFlowName(): string {
    if (!this.flowConfig) return 'No Flow Loaded';
    return this.flowConfig.name || this.flowConfig.type || 'Untitled Flow';
  }

  runFlow(): void {
    if (!this.flowConfig || this.progress.status === 'running') return;

    this.resetProgress();
    this.progress.status = 'running';
    this.progress.executionStartTime = new Date();
    this.events = [];
    this.stepsCompleted = 0;
    this.startTimer();

    // Subscribe to events
    this.eventSubscription = this.flowService.events$.subscribe(event => {
      this.events.push(event);
      this.handleEvent(event);
    });

    // Run the flow
    const context: any = {
      executionControl: {
        checkPause: () => this.checkPause()
      }
    };

    // Track context
    this.currentContext = context;

    this.flowService.run(this.flowConfig, context)
      .then(() => {
        this.progress.status = 'completed';
        this.progress.percentComplete = 100;
        this.stopTimer();
        this.cdr.markForCheck();
      })
      .catch(error => {
        this.progress.status = 'error';
        this.progress.error = error;
        this.stopTimer();
        this.cdr.markForCheck();
      });
  }

  async checkPause(): Promise<void> {
    if (this.isPausedState) {
      return new Promise<void>(resolve => {
        this.pauseResolver = resolve;
      });
    }
    return Promise.resolve();
  }

  togglePause() {
    if (this.isPausedState) {
      // Resume
      this.isPausedState = false;
      this.progress.status = 'running';
      this.startTimer();
      if (this.pauseResolver) {
        this.pauseResolver();
        this.pauseResolver = null;
      }
    } else {
      // Pause
      this.isPausedState = true;
      this.progress.status = 'paused';
      this.stopTimer();
    }
    this.cdr.markForCheck();
  }

  isPaused() {
    return this.progress.status === 'paused';
  }

  getContextJson() {
    // Avoid circular references if any
    const safeContext = { ...this.currentContext };
    delete safeContext.emit;
    delete safeContext.executionControl;
    return JSON.stringify(safeContext, null, 2);
  }

  copyContext() {
    navigator.clipboard.writeText(this.getContextJson());
  }

  stopFlow(): void {
    this.eventSubscription?.unsubscribe();
    this.progress.status = 'idle';
    // If paused, release it to stop properly
    if (this.pauseResolver) {
      this.pauseResolver();
      this.pauseResolver = null;
    }
    this.isPausedState = false;
    this.cdr.markForCheck();
  }

  resetProgress(): void {
    this.progress = {
      currentStep: '',
      currentStepIndex: 0,
      totalSteps: 0,
      sequenceIteration: 1,
      totalIterations: 1,
      percentComplete: 0,
      estimatedEndTime: null,
      executionStartTime: null,
      status: 'idle'
    };
    this.events = [];
    this.stepsCompleted = 0;
    this.eventSubscription?.unsubscribe();
    this.currentStepConfig = null;
    this.cdr.markForCheck();
  }

  private handleEvent(event: FlowEvent): void {
    if (this.events.length > 50) this.events.shift();

    if (event.type === 'stepStart') {
      const stepName = event.stepConfig?.name || event.stepType || '';
      this.progress.currentStep = stepName;

      // Update visualizer active step
      if (event.stepConfig) {
        this.currentStepConfig = event.stepConfig;
      }

      // Update from context's flowState
      const flowState = this.currentContext?.flowState;
      if (flowState) {
        this.progress.currentStepIndex = flowState.currentStepNo || 0;
        this.progress.totalSteps = flowState.totalSteps || 0;

        // Get iteration info from repeatCount hierarchy
        if (flowState.repeatCount) {
          this.progress.sequenceIteration = flowState.repeatCount.currentStepIteration || 1;
          this.progress.totalIterations = flowState.repeatCount.currentStepTotalIterations || 1;
        } else {
          this.progress.sequenceIteration = 1;
          this.progress.totalIterations = 1;
        }
      }

      this.scheduleUpdate();
    } else if (event.type === 'stepEnd') {
      this.stepsCompleted++;
      this.updateProgress();
      this.scheduleUpdate();
    }
  }
  private scheduleUpdate() {
    if (!this.updatePending) {
      this.updatePending = true;
      this.ngZone.runOutsideAngular(() => {
        requestAnimationFrame(() => {
          this.ngZone.run(() => {
            this.cdr.markForCheck();
            this.updatePending = false;
          });
        });
      });
    }
  }

  private updateProgress(): void {
    if (this.progress.totalSteps > 0) {
      this.progress.percentComplete = (this.progress.currentStepIndex / this.progress.totalSteps) * 100;
    } else {
      // Fallback: estimate based on events
      this.progress.percentComplete = Math.min((this.stepsCompleted / 10) * 100, 95);
    }

    // Calculate estimated end time
    if (this.progress.executionStartTime && this.stepsCompleted > 0) {
      const elapsed = Date.now() - this.progress.executionStartTime.getTime();
      this.avgStepDuration = elapsed / this.stepsCompleted;

      if (this.progress.totalSteps > 0) {
        const remainingSteps = this.progress.totalSteps - this.stepsCompleted;
        const estimatedRemaining = remainingSteps * this.avgStepDuration;
        this.progress.estimatedEndTime = new Date(Date.now() + estimatedRemaining);
      }
    }
  }

  formatTime(date: Date | null): string {
    if (!date) return 'N/A';
    return date.toLocaleTimeString();
  }

  formatEventTime(timestamp: number): string {
    return new Date(timestamp).toLocaleTimeString();
  }

  getElapsedTime(): string {
    if (!this.progress.executionStartTime) return '0s';
    const elapsed = Date.now() - this.progress.executionStartTime.getTime();
    const seconds = Math.floor(elapsed / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  }

  isRunning(): boolean {
    return this.progress.status === 'running';
  }

  isIdle(): boolean {
    return this.progress.status === 'idle';
  }

  isNotRunning(): boolean {
    return this.progress.status !== 'running';
  }

  isNotIdle(): boolean {
    return this.progress.status !== 'idle';
  }

  private startTimer() {
    this.stopTimer();
    this.ngZone.runOutsideAngular(() => {
      this.timerInterval = setInterval(() => {
        this.ngZone.run(() => {
          this.cdr.markForCheck();
        });
      }, 1000);
    });
  }

  private stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
}
