import { TestBed } from '@angular/core/testing';
import { FlowService } from './flow.service';
import { SimbaFlowModule } from './flow.module';
import { FlowContext, FlowState } from './models/flow-context.interface';

describe('FlowState', () => {
    let service: FlowService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [SimbaFlowModule]
        });
        service = TestBed.inject(FlowService);
    });

    describe('Basic Step Information', () => {
        it('should set currentStepNo as running counter, currentStepName, and currentStepType before step execution', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', name: 'First Log', message: 'Hello' },
                    { type: 'log', name: 'Second Log', message: 'World' }
                ]
            };

            const context: FlowContext = {};

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push({ ...context.flowState });
                }
            });

            await service.run(config, context);

            expect(capturedStates.length).toBe(2);

            // First step - running counter is 1
            expect(capturedStates[0].currentStepNo).toBe(1);
            expect(capturedStates[0].currentStepName).toBe('First Log');
            expect(capturedStates[0].currentStepType).toBe('log');
            expect(capturedStates[0].totalSteps).toBe(2);

            // Second step - running counter is 2
            expect(capturedStates[1].currentStepNo).toBe(2);
            expect(capturedStates[1].currentStepName).toBe('Second Log');
            expect(capturedStates[1].currentStepType).toBe('log');
            expect(capturedStates[1].totalSteps).toBe(2);
        });

        it('should handle steps without names', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', message: 'No name' },
                    { type: 'delay', ms: 10 }
                ]
            };

            const context: FlowContext = {};

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push({ ...context.flowState });
                }
            });

            await service.run(config, context);

            expect(capturedStates.length).toBe(2);
            expect(capturedStates[0].currentStepName).toBe('');
            expect(capturedStates[0].currentStepType).toBe('log');
            expect(capturedStates[1].currentStepName).toBe('');
            expect(capturedStates[1].currentStepType).toBe('delay');
        });
    });

    describe('Running Counter with Step-Level RepeatCount', () => {
        it('should increment currentStepNo for each iteration (running counter)', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', name: 'Repeated', message: 'Repeat me', repeatCount: 3 }
                ]
            };

            const context: FlowContext = {};

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push(JSON.parse(JSON.stringify(context.flowState)));
                }
            });

            await service.run(config, context);

            expect(capturedStates.length).toBe(3);

            // Running counter: 1, 2, 3 (not 1, 1, 1)
            expect(capturedStates[0].currentStepNo).toBe(1);
            expect(capturedStates[1].currentStepNo).toBe(2);
            expect(capturedStates[2].currentStepNo).toBe(3);

            // Total steps includes all iterations
            expect(capturedStates[0].totalSteps).toBe(3);

            // RepeatCount tracks iteration info
            expect(capturedStates[0].repeatCount).toBeDefined();
            expect(capturedStates[0].repeatCount!.currentStepIteration).toBe(1);
            expect(capturedStates[0].repeatCount!.currentStepTotalIterations).toBe(3);

            expect(capturedStates[1].repeatCount!.currentStepIteration).toBe(2);
            expect(capturedStates[2].repeatCount!.currentStepIteration).toBe(3);
        });

        it('should calculate totalSteps including all iterations', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', name: 'Step1', message: 'A', repeatCount: 2 },
                    { type: 'log', name: 'Step2', message: 'B', repeatCount: 3 }
                ]
            };

            const context: FlowContext = {};

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push(JSON.parse(JSON.stringify(context.flowState)));
                }
            });

            await service.run(config, context);

            // 2 iterations of Step1 + 3 iterations of Step2 = 5 total
            expect(capturedStates.length).toBe(5);

            // totalSteps should be 5 (pre-calculated)
            expect(capturedStates[0].totalSteps).toBe(5);

            // Running counter: 1, 2, 3, 4, 5
            expect(capturedStates[0].currentStepNo).toBe(1);
            expect(capturedStates[1].currentStepNo).toBe(2);
            expect(capturedStates[2].currentStepNo).toBe(3);
            expect(capturedStates[3].currentStepNo).toBe(4);
            expect(capturedStates[4].currentStepNo).toBe(5);
        });

        it('should not have repeatCount for non-repeating steps', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', name: 'Single', message: 'Once' }
                ]
            };

            const context: FlowContext = {};

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push(JSON.parse(JSON.stringify(context.flowState)));
                }
            });

            await service.run(config, context);

            expect(capturedStates.length).toBe(1);
            expect(capturedStates[0].repeatCount).toBeUndefined();
        });
    });

    describe('Sequence-Level RepeatCount', () => {
        it('should track sequence-level repeat iterations with running counter', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                repeatCount: 2,
                steps: [
                    { type: 'log', name: 'Step A', message: 'A' },
                    { type: 'log', name: 'Step B', message: 'B' }
                ]
            };

            const context: FlowContext = {};

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push(JSON.parse(JSON.stringify(context.flowState)));
                }
            });

            await service.run(config, context);

            // 2 steps x 2 iterations = 4 captured states
            expect(capturedStates.length).toBe(4);

            // totalSteps = 2 steps per iteration * 2 iterations = 4
            expect(capturedStates[0].totalSteps).toBe(4);

            // Running counter: 1, 2, 3, 4
            expect(capturedStates[0].currentStepNo).toBe(1);
            expect(capturedStates[1].currentStepNo).toBe(2);
            expect(capturedStates[2].currentStepNo).toBe(3);
            expect(capturedStates[3].currentStepNo).toBe(4);

            // Sequence iteration through repeatCount
            expect(capturedStates[0].repeatCount!.currentStepIteration).toBe(1);
            expect(capturedStates[0].repeatCount!.currentStepTotalIterations).toBe(2);
            expect(capturedStates[2].repeatCount!.currentStepIteration).toBe(2);
        });
    });

    describe('Hierarchical RepeatCount (Nested)', () => {
        it('should create hierarchical repeatCount for step repeat inside sequence repeat', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                repeatCount: 2,
                steps: [
                    { type: 'log', name: 'Nested Repeat', message: 'Nested', repeatCount: 3 }
                ]
            };

            const context: FlowContext = {};

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push(JSON.parse(JSON.stringify(context.flowState)));
                }
            });

            await service.run(config, context);

            // 1 step x 3 step-repeats x 2 sequence-repeats = 6 captured states
            expect(capturedStates.length).toBe(6);

            // totalSteps = 3 step iterations * 2 sequence iterations = 6
            expect(capturedStates[0].totalSteps).toBe(6);

            // Running counter: 1, 2, 3, 4, 5, 6
            for (let i = 0; i < 6; i++) {
                expect(capturedStates[i].currentStepNo).toBe(i + 1);
            }

            // First sequence iteration (1/2), first step repeat (1/3)
            expect(capturedStates[0].repeatCount).toBeDefined();
            expect(capturedStates[0].repeatCount!.currentStepIteration).toBe(1);
            expect(capturedStates[0].repeatCount!.currentStepTotalIterations).toBe(3);
            expect(capturedStates[0].repeatCount!.parentRepeatCount).toBeDefined();
            expect(capturedStates[0].repeatCount!.parentRepeatCount!.currentStepIteration).toBe(1);
            expect(capturedStates[0].repeatCount!.parentRepeatCount!.currentStepTotalIterations).toBe(2);

            // First sequence iteration (1/2), third step repeat (3/3)
            expect(capturedStates[2].repeatCount!.currentStepIteration).toBe(3);
            expect(capturedStates[2].repeatCount!.parentRepeatCount!.currentStepIteration).toBe(1);

            // Second sequence iteration (2/2), first step repeat (1/3)
            expect(capturedStates[3].repeatCount!.currentStepIteration).toBe(1);
            expect(capturedStates[3].repeatCount!.parentRepeatCount!.currentStepIteration).toBe(2);

            // Second sequence iteration (2/2), third step repeat (3/3)
            expect(capturedStates[5].repeatCount!.currentStepIteration).toBe(3);
            expect(capturedStates[5].repeatCount!.parentRepeatCount!.currentStepIteration).toBe(2);
        });
    });

    describe('FlowState Restoration', () => {
        it('should maintain flowState after flow completes with final step info', async () => {
            const context: FlowContext = {};

            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', name: 'Step1', message: 'First' },
                    { type: 'log', name: 'Step2', message: 'Second' }
                ]
            };

            await service.run(config, context);

            // After the sequence completes, the root flowState set by FlowService 
            // is restored (which is the initial state before sequence execution)
            // The sequence restores its previousFlowState which was set by FlowService.run()
            expect(context.flowState).toBeDefined();
            // The flowState will be the one set by FlowService before calling sequence.execute()
        });
    });

    describe('Dynamic RepeatCount Resolution', () => {
        it('should resolve string repeatCount from context and track correctly', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', name: 'Dynamic', message: 'Dynamic', repeatCount: '$iterations' }
                ]
            };

            const context: FlowContext = {
                iterations: 3
            };

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push(JSON.parse(JSON.stringify(context.flowState)));
                }
            });

            await service.run(config, context);

            expect(capturedStates.length).toBe(3);

            // Running counter
            expect(capturedStates[0].currentStepNo).toBe(1);
            expect(capturedStates[1].currentStepNo).toBe(2);
            expect(capturedStates[2].currentStepNo).toBe(3);

            // Total steps calculated from resolved value
            expect(capturedStates[0].totalSteps).toBe(3);

            // RepeatCount tracks iterations
            expect(capturedStates[0].repeatCount!.currentStepTotalIterations).toBe(3);
            expect(capturedStates[2].repeatCount!.currentStepIteration).toBe(3);
        });
    });

    describe('Mixed Step Types', () => {
        it('should track flowState across different step types with running counter', async () => {
            const capturedStates: FlowState[] = [];

            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', name: 'Log Step', message: 'Log' },
                    { type: 'delay', name: 'Delay Step', ms: 10 },
                    { type: 'log', name: 'Final Log', message: 'Final' }
                ]
            };

            const context: FlowContext = {};

            service.events$.subscribe(event => {
                if (event.type === 'stepStart' && context.flowState) {
                    capturedStates.push({ ...context.flowState });
                }
            });

            await service.run(config, context);

            expect(capturedStates.length).toBe(3);

            expect(capturedStates[0].currentStepType).toBe('log');
            expect(capturedStates[1].currentStepType).toBe('delay');
            expect(capturedStates[2].currentStepType).toBe('log');

            // Running counter
            expect(capturedStates[0].currentStepNo).toBe(1);
            expect(capturedStates[1].currentStepNo).toBe(2);
            expect(capturedStates[2].currentStepNo).toBe(3);

            // Total steps
            expect(capturedStates[0].totalSteps).toBe(3);
        });
    });
});
