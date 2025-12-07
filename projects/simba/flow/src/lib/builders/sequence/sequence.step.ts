import { Step } from '../../models/step.interface';
import { FlowContext, FlowState, FlowStateRepeat } from '../../models/flow-context.interface';

export class SequenceStep implements Step {
    constructor(private steps: Step[], private repeatCount: number | string = 1) { }

    /**
     * Calculate total step executions including all iterations.
     * This pre-calculates the total count before execution for accurate progress tracking.
     */
    private calculateTotalSteps(context: FlowContext): number {
        let total = 0;

        for (const step of this.steps) {
            const config = (step as any).config;
            const isSequence = config?.type === 'sequence';

            // Get repeat count for this step
            let stepRepeat = !isSequence && config?.repeatCount ? config.repeatCount : 1;
            if (context.resolve && (typeof stepRepeat === 'string')) {
                const val = context.resolve(stepRepeat);
                stepRepeat = parseInt(val, 10);
                if (isNaN(stepRepeat)) stepRepeat = 1;
            }

            total += stepRepeat;
        }

        return total;
    }

    async execute(context: FlowContext): Promise<void> {
        const previousFlowState = context.flowState;

        // Get running step counter from context or start at 0
        let runningStepCounter = context['_runningStepCounter'] || 0;

        let resolvedRepeat = context.resolve ? context.resolve(this.repeatCount) : this.repeatCount;
        // Ensure it's a number
        let maxIteration = parseInt(resolvedRepeat, 10);
        if (isNaN(maxIteration)) maxIteration = 1;

        // Calculate total steps for this sequence (including repeats)
        const stepsPerIteration = this.calculateTotalSteps(context);
        const totalStepsInSequence = stepsPerIteration * maxIteration;

        // Add to parent's total if exists, otherwise set as total
        const baseTotalSteps = context['_totalStepsCalculated'] || 0;
        if (!context['_totalStepsCalculated']) {
            context['_totalStepsCalculated'] = totalStepsInSequence;
        }

        for (let iteration = 1; iteration <= maxIteration; iteration++) {
            for (const step of this.steps) {
                const config = (step as any).config;

                // If step is not a sequence, handle repetition here.
                // Sequences handle their own repetition internally.
                const isSequence = config?.type === 'sequence';
                let repeat = !isSequence && config?.repeatCount ? config.repeatCount : 1;

                // Resolve repeat count for child steps if possible
                if (context.resolve && (typeof repeat === 'string')) {
                    const val = context.resolve(repeat);
                    repeat = parseInt(val, 10);
                    if (isNaN(repeat)) repeat = 1;
                }

                for (let r = 0; r < repeat; r++) {
                    // Increment running counter
                    runningStepCounter++;
                    context['_runningStepCounter'] = runningStepCounter;

                    // Build hierarchical repeat count structure
                    let repeatCountState: FlowStateRepeat | undefined = undefined;

                    if (repeat > 1 || maxIteration > 1) {
                        // Start with step-level repeat (innermost)
                        if (repeat > 1) {
                            repeatCountState = {
                                currentStepIteration: r + 1,
                                currentStepTotalIterations: repeat
                            };
                        }

                        // Add sequence iteration as parent if applicable
                        if (maxIteration > 1) {
                            const sequenceRepeat: FlowStateRepeat = {
                                currentStepIteration: iteration,
                                currentStepTotalIterations: maxIteration,
                                parentRepeatCount: previousFlowState?.repeatCount
                            };

                            if (repeatCountState) {
                                repeatCountState.parentRepeatCount = sequenceRepeat;
                            } else {
                                repeatCountState = sequenceRepeat;
                            }
                        } else if (repeatCountState && previousFlowState?.repeatCount) {
                            // Only step repeat, but inherit parent's repeat context
                            repeatCountState.parentRepeatCount = previousFlowState.repeatCount;
                        }
                    } else if (previousFlowState?.repeatCount) {
                        // No repeat at this level, but carry forward parent context
                        repeatCountState = previousFlowState.repeatCount;
                    }

                    // Update context with flow state before step execution
                    const newFlowState: FlowState = {
                        currentStepNo: runningStepCounter,
                        currentStepName: config?.name || '',
                        currentStepType: config?.type || 'unknown',
                        totalSteps: context['_totalStepsCalculated'] || totalStepsInSequence,
                        repeatCount: repeatCountState
                    };

                    context.flowState = newFlowState;

                    if (context.emit && config) {
                        context.emit({
                            type: 'stepStart',
                            stepType: config.type,
                            stepConfig: config,
                            timestamp: Date.now()
                        });
                    }

                    try {
                        if (context.executionControl) {
                            await context.executionControl.checkPause();
                        }
                        await step.execute(context);

                        if (context.emit && config) {
                            context.emit({
                                type: 'stepEnd',
                                stepType: config.type,
                                stepConfig: config,
                                timestamp: Date.now()
                            });
                        }
                    } catch (error) {
                        if (context.emit && config) {
                            context.emit({
                                type: 'stepEnd',
                                stepType: config.type,
                                stepConfig: config,
                                timestamp: Date.now(),
                                error
                            });
                        }
                        throw error;
                    }
                }
            }
        }

        // Restore previous state
        context.flowState = previousFlowState;
    }
}
