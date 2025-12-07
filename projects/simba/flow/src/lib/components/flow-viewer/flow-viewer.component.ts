import { Component, Input, OnChanges, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, ViewChild, ElementRef } from '@angular/core';
import { StepBuilderRegistryService } from '../../services/step-builder-registry.service';

interface FlowNode {
  id: string;
  type: string;
  label: string;
  icon: string;
  color: string;
  config: any;
  repeatCount: number;
  children?: FlowNode[];
  x: number;
  y: number;
  width: number;
  height: number;
  active: boolean;
  iteration?: number;
  totalIterations?: number;
  collapsed?: boolean;
  runningChild?: string;
  hasActiveChild?: boolean; // For container steps
}

@Component({
  selector: 'simba-flow-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flow-viewer" [class.compact]="compact">
      <div class="canvas-container" #canvasContainer>
        <svg [attr.width]="svgWidth" [attr.height]="svgHeight" class="flow-canvas">
        <defs>
          <filter id="activeGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#2196F3" flood-opacity="0.6"/>
          </filter>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#666" />
          </marker>
        </defs>
        
        <!-- Connections -->
        <g *ngFor="let conn of connections">
          <path [attr.d]="conn.path" 
                stroke="#666" 
                stroke-width="2" 
                fill="none" 
                marker-end="url(#arrowhead)" />
        </g>
        
        <!-- Nodes -->
        <g *ngFor="let node of nodes">
          <!-- Node Box -->
          <rect [attr.x]="node.x" [attr.y]="node.y" 
                [attr.width]="node.width" [attr.height]="node.height" 
                rx="4" 
                [attr.fill]="node.type === 'sequence' ? '#f0f0f0' : 'white'" 
                [attr.stroke]="node.active ? '#2196F3' : node.color" 
                [attr.stroke-width]="node.active ? 3 : 2"
                [style.filter]="node.active ? 'url(#activeGlow)' : ''" />
          
          <!-- Header/Icon Background for non-sequence -->
          <rect *ngIf="node.type !== 'sequence'"
                [attr.x]="node.x" [attr.y]="node.y" 
                [attr.width]="40" [attr.height]="node.height" 
                rx="4"
                [attr.fill]="node.color" />

          <!-- Icon using foreignObject for Material Icons -->
          <foreignObject [attr.x]="node.x" [attr.y]="node.y" 
                         [attr.width]="40" [attr.height]="node.height">
            <div xmlns="http://www.w3.org/1999/xhtml" class="svg-icon-container" 
                 [style.color]="node.type === 'sequence' ? node.color : 'white'">
              <i class="material-icons">{{ node.icon }}</i>
            </div>
          </foreignObject>
          
          <!-- Iteration Badge - shown on active steps or containers with active children -->
          <foreignObject *ngIf="(node.active || node.hasActiveChild) && node.repeatCount > 1 && node.iteration"
                         [attr.x]="node.x - 20" [attr.y]="node.y - 12"
                         width="60" height="20">
             <div xmlns="http://www.w3.org/1999/xhtml" class="iteration-badge">
               {{ node.iteration }}/{{ node.totalIterations || node.repeatCount }}
             </div>
          </foreignObject>

           <!-- Label (Name + Type) -->
           <foreignObject [attr.x]="node.type === 'sequence' ? node.x + 35 : node.x + 45" 
                         [attr.y]="node.y" 
                         [attr.width]="node.width - (node.type === 'sequence' ? 60 : 70)" 
                         [attr.height]="node.height">
             <div xmlns="http://www.w3.org/1999/xhtml" class="node-label-container">
               <div class="node-name" [title]="node.label">{{ node.label }}</div>
               <div class="node-type-badge">{{ node.type }}</div>
             </div>
          </foreignObject>

          <!-- Repeat Indicator -->
          <foreignObject *ngIf="node.repeatCount > 1" 
                         [attr.x]="node.x + node.width - (compact ? 45 : 60)" 
                         [attr.y]="node.y" 
                         [attr.width]="compact ? 40 : 55" 
                         height="20">
            <div xmlns="http://www.w3.org/1999/xhtml" class="repeat-indicator" [class.compact]="compact">
              <i class="material-icons">repeat</i> {{ node.repeatCount }}x
            </div>
          </foreignObject>

           <!-- Collapse Toggle -->
          <!-- Position on right edge -->
          <foreignObject *ngIf="node.type === 'sequence'"
                         [attr.x]="node.x + node.width - 25" 
                         [attr.y]="node.y + (node.height/2) - 10"
                         width="20" height="20">
             <div xmlns="http://www.w3.org/1999/xhtml" class="collapse-toggle" (click)="toggleCollapse(node)">
               <i class="material-icons">{{ node.collapsed ? 'expand_more' : 'expand_less' }}</i>
             </div>
          </foreignObject>

          <!-- Running Child Indicator (if collapsed) -->
           <foreignObject *ngIf="node.collapsed && node.runningChild"
                         [attr.x]="node.x + 10" [attr.y]="node.y + node.height - 10"
                         [attr.width]="node.width - 20" height="20" style="overflow: visible;">
             <div xmlns="http://www.w3.org/1999/xhtml" class="running-child-badge">
               <i class="material-icons spin">sync</i> {{ node.runningChild }}
             </div>
          </foreignObject>
        </g>
      </svg>
      </div>
    </div>
  `,
  styles: [`
    .flow-viewer {
      padding: 20px;
      background: #f9f9f9;
      border-radius: 8px;
      border: 1px solid #ddd;
    }
    .canvas-container {
      display: flex;
      justify-content: center;
      overflow-x: auto;
    }
    .flow-canvas {
      background: white;
      border: 1px solid #ddd;
      border-radius: 4px;
    }
    .svg-icon-container {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      width: 100%;
    }
    .svg-icon-container .material-icons {
      font-size: 20px;
    }
    .flow-viewer.compact .svg-icon-container .material-icons {
      font-size: 16px;
    }
    .iteration-badge {
      background: #FF9800;
      color: white;
      border-radius: 10px;
      font-size: 10px;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 1px 2px rgba(0,0,0,0.2);
      padding: 0 6px;
      white-space: nowrap;
      height: 100%;
    }
    .repeat-indicator {
      display: flex;
      align-items: center;
      gap: 2px;
      font-size: 10px;
      font-weight: bold;
      color: #666;
    }
    .repeat-indicator .material-icons {
      font-size: 12px;
    }
    .repeat-indicator.compact {
      font-size: 9px;
    }
    .repeat-indicator.compact .material-icons {
      font-size: 10px;
    }
    .collapse-toggle {
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #777;
    }
    .collapse-toggle .material-icons {
      font-size: 18px;
    }
    .collapse-toggle:hover {
      color: #333;
    }
    .node-label-container {
      display: flex;
      flex-direction: column;
      justify-content: center;
      height: 100%;
      padding-left: 5px;
      overflow: hidden;
    }
    .node-name {
      font-weight: 600;
      font-size: 11px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: #333;
    }
    .node-type-badge {
      font-size: 9px;
      color: #888;
      text-transform: uppercase;
    }
    .running-child-badge {
      display: flex;
      align-items: center;
      justify-content: center;
      background: #E3F2FD;
      color: #1976D2;
      border-radius: 4px;
      padding: 2px 4px;
      font-size: 10px;
      gap: 4px;
      border: 1px solid #BBDEFB;
      white-space: nowrap;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      position: absolute; /* To break out if possible, though SVG limits */
    }
    .running-child-badge .material-icons {
      font-size: 12px;
    }
    .spin {
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      100% { transform: rotate(360deg); }
    }
  `]
})
export class FlowViewerComponent implements OnChanges {
  @Input() compact = false;
  @Input() currentIteration = 1;
  @Input() totalIterations = 1;
  @ViewChild('canvasContainer') containerRef!: ElementRef;

  @Input() set flowConfig(config: any) {
    if (config) {
      this._config = config;
      this.updateDimensions();
      this.buildFlowVisualization(config);
    }
  }

  @Input() set activeStepConfig(step: any) {
    this._activeStep = step;
    this.updateActiveStatus();
  }

  _config: any;
  _activeStep: any;

  nodes: FlowNode[] = [];
  connections: any[] = [];
  svgWidth = 800;
  svgHeight = 600;

  private nodeIdCounter = 0;
  private NODE_HEIGHT = 50;
  private NODE_WIDTH = 200;
  private V_GAP = 40;

  private collapsedState = new Map<string, boolean>();

  constructor(
    private registry: StepBuilderRegistryService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['compact']) {
      this.updateDimensions();
      if (this._config) {
        this.buildFlowVisualization(this._config);
      }
    }
    if (changes['currentIteration']) {
      this.updateActiveStatus();
    }
  }

  private updateDimensions() {
    if (this.compact) {
      this.NODE_WIDTH = 140;
      this.NODE_HEIGHT = 36;
      this.V_GAP = 24;
    } else {
      this.NODE_WIDTH = 200;
      this.NODE_HEIGHT = 50;
      this.V_GAP = 40;
    }
  }

  private updateActiveStatus() {
    // Helper to check if a config contains the active step
    const containsActiveStep = (config: any): boolean => {
      if (!config || !this._activeStep) return false;
      if (config === this._activeStep) return true;
      if (config.steps) {
        return config.steps.some((s: any) => containsActiveStep(s));
      }
      return false;
    };

    this.nodes.forEach(node => {
      node.active = this._activeStep && node.config === this._activeStep;
      node.hasActiveChild = node.type === 'sequence' && containsActiveStep(node.config);

      if (node.active) {
        node.iteration = this.currentIteration;
        node.totalIterations = this.totalIterations;
        this.scrollToNode(node);
      }

      // For container steps that have active children, also show iteration badge
      if (node.hasActiveChild && node.repeatCount > 1) {
        // The iteration for containers comes from the sequence's own repeat count context
        // This would typically be handled by the parent sequence's iteration
        node.iteration = this.currentIteration;
        node.totalIterations = node.repeatCount;
      }

      // Check for running child in collapsed node using CONFIG
      if (node.collapsed && node.config.steps && this._activeStep) {
        const findRunningStepName = (steps: any[]): string | null => {
          for (const s of steps) {
            if (s === this._activeStep) return s.name || s.type;
            if (s.steps) {
              const found = findRunningStepName(s.steps);
              if (found) return found;
            }
          }
          return null;
        };
        node.runningChild = findRunningStepName(node.config.steps) || undefined;
      } else {
        node.runningChild = undefined;
      }
    });
    this.cdr.markForCheck();
  }

  private scrollToNode(node: FlowNode) {
    if (!this.containerRef) return;
    const container = this.containerRef.nativeElement;

    // Calculate center position
    const nodeCenterX = node.x + node.width / 2;
    const containerWidth = container.clientWidth;

    // Scroll to center the node
    const scrollLeft = nodeCenterX - containerWidth / 2;

    // Also scroll vertically? Center vertically as well?
    const nodeCenterY = node.y + node.height / 2;
    const containerHeight = container.clientHeight;
    const scrollTop = nodeCenterY - containerHeight / 2;

    container.scrollTo({
      left: scrollLeft,
      top: scrollTop,
      behavior: 'smooth'
    });
  }

  private buildFlowVisualization(config: any): void {
    this.nodes = [];
    this.connections = [];
    this.nodeIdCounter = 0;

    let rootSteps = [];
    if (config.type === 'sequence' && config.steps) {
      rootSteps = config.steps;
    } else {
      rootSteps = [config];
    }

    const { endY } = this.layoutSequence(rootSteps, 50, 50);
    this.svgHeight = Math.max(600, endY + 100);
    this.svgWidth = Math.max(800, 400); // Dynamic width? For now static min
    this.updateActiveStatus(); // Apply active status after build
    this.cdr.markForCheck();
  }

  private layoutSequence(steps: any[], x: number, startY: number): { endY: number, lastNode: FlowNode | null } {
    let currentY = startY;
    let previousNode: FlowNode | null = null;

    for (const stepConfig of steps) {
      const result = this.layoutStep(stepConfig, x, currentY);

      if (previousNode) {
        // Connect previous node (or end of previous sequence) to this node
        this.connect(previousNode, result.startNode);
      }

      currentY = result.endY + this.V_GAP;
      previousNode = result.endNode;
    }

    return { endY: currentY, lastNode: previousNode };
  }

  private layoutStep(stepConfig: any, x: number, y: number): { startNode: FlowNode, endNode: FlowNode, endY: number } {
    const node = this.createNode(stepConfig);
    node.x = x;
    node.y = y;
    this.nodes.push(node);

    let endNode = node;
    let currentY = y + this.NODE_HEIGHT;

    if (node.type === 'sequence' && stepConfig.steps && stepConfig.steps.length > 0) {
      // Check if collapsed
      const isCollapsed = this.collapsedState.get(stepConfig.name) || false;
      node.collapsed = isCollapsed;

      if (!isCollapsed) {
        const childX = x + 40;
        const childStartY = currentY + this.V_GAP;

        let childPrev: FlowNode | null = node;
        let childY = childStartY;

        for (const childStep of stepConfig.steps) {
          const childResult = this.layoutStep(childStep, childX, childY);
          if (childPrev) {
            this.connect(childPrev, childResult.startNode);
          }
          childPrev = childResult.endNode;
          childY = childResult.endY + this.V_GAP;
        }

        endNode = childPrev!;
        currentY = childY - this.V_GAP;
      }
    }
    return { startNode: node, endNode: endNode, endY: currentY };
  }

  toggleCollapse(node: FlowNode) {
    if (node.config.name) {
      const newState = !this.collapsedState.get(node.config.name);
      this.collapsedState.set(node.config.name, newState);
      this.buildFlowVisualization(this._config);
    }
  }

  private createNode(config: any): FlowNode {
    const builder = this.registry.get(config.type);
    return {
      id: `node-${this.nodeIdCounter++}`,
      type: config.type,
      label: config.name || builder?.label || config.type,
      icon: builder?.icon || 'extension',
      color: builder?.headerColor || '#999',
      config,
      repeatCount: config.repeatCount || 1,
      width: this.NODE_WIDTH,
      height: this.NODE_HEIGHT,
      x: 0,
      y: 0,
      active: false
    };
  }

  private connect(source: FlowNode, target: FlowNode) {
    const startX = (source.x || 0) + (source.width / 2);
    const startY = (source.y || 0) + source.height;
    const endX = (target.x || 0) + (target.width / 2);
    const endY = (target.y || 0);

    let path = '';
    if (Math.abs(startX - endX) < 1) {
      path = `M ${startX} ${startY} L ${endX} ${endY}`;
    } else {
      const midY = startY + (endY - startY) / 2;
      path = `M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`;
    }

    this.connections.push({ path });
  }
}
