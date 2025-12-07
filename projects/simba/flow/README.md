# @simba/flow

A powerful Angular library for building, visualizing, and executing configurable workflow flows.

## Features

- **Flow Builder** - Visual drag-and-drop flow builder component
- **Flow Viewer** - Displays flow structure with active step highlighting
- **Flow Runner** - Executes flows with progress tracking, pause/resume support
- **Step Registry** - Extensible step type system for custom behaviors
- **Flow State Tracking** - Real-time execution state with iteration tracking

## Installation

```bash
npm install @simba/flow
```

## Usage

### Basic Flow Execution

```typescript
import { FlowService } from '@simba/flow';

@Component({...})
export class MyComponent {
  constructor(private flowService: FlowService) {}

  async runFlow() {
    const config = {
      type: 'sequence',
      steps: [
        { type: 'log', name: 'Step 1', message: 'Hello' },
        { type: 'delay', ms: 1000 },
        { type: 'log', name: 'Step 2', message: 'World' }
      ]
    };

    await this.flowService.run(config);
  }
}
```

### Using Flow Components

```html
<!-- Flow Builder -->
<simba-flow-builder [flowConfig]="config" (flowChange)="onConfigChange($event)"></simba-flow-builder>

<!-- Flow Viewer -->
<simba-flow-viewer 
  [flowConfig]="config" 
  [activeStepConfig]="currentStep"
  [currentIteration]="iteration"
  [totalIterations]="total">
</simba-flow-viewer>

<!-- Flow Runner -->
<simba-flow-runner [showEventLog]="true"></simba-flow-runner>
```

## Flow State (context.flowState)

The flow execution automatically tracks state in `context.flowState` before each step execution:

### FlowState Interface

```typescript
interface FlowState {
  /** Running counter of steps executed (includes iterations) */
  currentStepNo: number;
  /** Current step instance name (from config.name) */
  currentStepName: string;
  /** Current step type (from config.type) */
  currentStepType: string;
  /** Total number of steps that will run (pre-calculated including iterations) */
  totalSteps?: number;
  /** Hierarchical repeat count information */
  repeatCount?: FlowStateRepeat;
}

interface FlowStateRepeat {
  /** Current iteration number (1-indexed) */
  currentStepIteration: number;
  /** Total number of iterations to execute */
  currentStepTotalIterations: number;
  /** Parent repeat count context for nested repeats */
  parentRepeatCount?: FlowStateRepeat;
}
```

### Example: currentStepNo as Running Counter

Consider a flow with:
- Step A (repeatCount: 3)
- Step B (no repeat)

The `currentStepNo` will be: **1, 2, 3, 4** (not 1, 1, 1, 2)

The `totalSteps` will be: **4** (pre-calculated including all iterations)

### Example: Hierarchical repeatCount

For a sequence with `repeatCount: 2` containing a step with `repeatCount: 3`:

```typescript
// During execution, flowState.repeatCount structure:
{
  currentStepIteration: 2,      // Step repeat iteration 2 of 3
  currentStepTotalIterations: 3,
  parentRepeatCount: {
    currentStepIteration: 1,      // Sequence iteration 1 of 2
    currentStepTotalIterations: 2,
    parentRepeatCount: undefined   // No further nesting
  }
}
```

## Built-in Step Types

| Type | Description | Config Properties |
|------|-------------|-------------------|
| `sequence` | Container for ordered steps | `steps[]`, `repeatCount?` |
| `log` | Console log message | `message` |
| `delay` | Wait for duration | `ms` |

## Creating Custom Steps

```typescript
// 1. Create step implementation
export class MyCustomStep implements Step {
  constructor(private config: any) {}
  
  async execute(context: FlowContext): Promise<void> {
    const value = context.resolve(this.config.value);
    // ... step logic
  }
}

// 2. Create builder
export class MyCustomBuilder implements StepBuilder {
  type = 'myCustom';
  label = 'My Custom Step';
  icon = 'extension';
  headerColor = '#9C27B0';
  
  build(config: any): Step {
    return new MyCustomStep(config);
  }
}

// 3. Register builder
stepBuilderRegistry.register(new MyCustomBuilder());
```

## Development

### Build

```bash
ng build @simba/flow
```

### Running unit tests

```bash
ng test @simba/flow
```

## License

MIT
