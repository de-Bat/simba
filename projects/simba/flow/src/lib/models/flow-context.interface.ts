import { FlowEvent } from './flow-event.interface';

/**
 * Represents the repeat count state in a hierarchical structure.
 * Each level tracks its own iteration and can reference its parent.
 */
export interface FlowStateRepeat {
    /** Current iteration number (1-indexed) */
    currentStepIteration: number;
    /** Total number of iterations to execute */
    currentStepTotalIterations: number;
    /** Parent repeat count context for nested repeats */
    parentRepeatCount?: FlowStateRepeat;
}

/**
 * Represents the current state of the flow execution.
 * Updated before each step execution.
 */
export interface FlowState {
    /** Current step number (1-indexed) */
    currentStepNo: number;
    /** Current step instance name (from config.name) */
    currentStepName: string;
    /** Current step type (from config.type) */
    currentStepType: string;
    /** Total number of steps in the current sequence */
    totalSteps?: number;
    /** Hierarchical repeat count information */
    repeatCount?: FlowStateRepeat;
}

export interface FlowContext {
    [key: string]: any;
    /** Current flow execution state */
    flowState?: FlowState;
    emit?: (event: FlowEvent) => void;
    executionControl?: {
        checkPause: () => Promise<void>;
    };
    resolve?: (value: any) => any;
}
