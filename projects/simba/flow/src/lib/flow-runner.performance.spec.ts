import { TestBed } from '@angular/core/testing';
import { FlowService } from './flow.service';
import { SimbaFlowModule } from './flow.module';
import { FlowContext } from './models/flow-context.interface';

/**
 * Performance tests for FlowService (Flow Runner)
 * 
 * These tests measure execution time and performance characteristics
 * of the flow runner under various scenarios.
 */
describe('FlowRunner Performance', () => {
    let service: FlowService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [SimbaFlowModule]
        });
        service = TestBed.inject(FlowService);
    });

    /**
     * Helper function to measure execution time
     */
    async function measureExecutionTime(fn: () => Promise<void>): Promise<number> {
        const start = performance.now();
        await fn();
        const end = performance.now();
        return end - start;
    }

    /**
     * Helper function to create a sequence of log steps
     */
    function createLogSequence(count: number): any {
        return {
            type: 'sequence',
            steps: Array.from({ length: count }, (_, i) => ({
                type: 'log',
                name: `Step ${i + 1}`,
                message: `Log message ${i + 1}`
            }))
        };
    }

    /**
     * Helper function to create nested sequences
     */
    function createNestedSequence(depth: number, stepsPerLevel: number): any {
        if (depth <= 0) {
            return { type: 'log', message: 'Leaf' };
        }

        return {
            type: 'sequence',
            name: `Level ${depth}`,
            steps: Array.from({ length: stepsPerLevel }, () =>
                createNestedSequence(depth - 1, stepsPerLevel)
            )
        };
    }

    describe('Linear Sequence Performance', () => {
        it('should execute 10 steps within acceptable time', async () => {
            const config = createLogSequence(10);
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`10 steps execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(500); // Should complete within 500ms
        });

        it('should execute 50 steps within acceptable time', async () => {
            const config = createLogSequence(50);
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`50 steps execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(1000); // Should complete within 1s
        });

        it('should execute 100 steps within acceptable time', async () => {
            const config = createLogSequence(100);
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`100 steps execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(2000); // Should complete within 2s
        });

        it('should demonstrate linear scaling with step count', async () => {
            spyOn(console, 'log');

            const times: { count: number; time: number }[] = [];

            for (const count of [10, 25, 50, 75, 100]) {
                const config = createLogSequence(count);
                const time = await measureExecutionTime(() => service.run(config));
                times.push({ count, time });
            }

            // Log the results for analysis
            console.info('Step count scaling analysis:');
            times.forEach(t => console.info(`  ${t.count} steps: ${t.time.toFixed(2)}ms`));

            // Verify that execution time scales roughly linearly
            // (doubling steps should roughly double time, not exponentially increase)
            const time10 = times.find(t => t.count === 10)!.time;
            const time100 = times.find(t => t.count === 100)!.time;

            // Allow for some variance, but 100 steps shouldn't take more than 20x the time of 10 steps
            expect(time100).toBeLessThan(time10 * 20);
        });
    });

    describe('Repeat Count Performance', () => {
        it('should handle high repeat counts efficiently', async () => {
            const config = {
                type: 'sequence',
                steps: [
                    { type: 'log', name: 'Repeated Step', message: 'Repeat', repeatCount: 50 }
                ]
            };
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`50 repeats execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(1000);
        });

        it('should handle sequence-level repeats efficiently', async () => {
            const config = {
                type: 'sequence',
                repeatCount: 10,
                steps: [
                    { type: 'log', message: 'A' },
                    { type: 'log', message: 'B' },
                    { type: 'log', message: 'C' }
                ]
            };
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`Sequence repeat (10x3) execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(500);
        });

        it('should handle nested repeats efficiently', async () => {
            const config = {
                type: 'sequence',
                repeatCount: 5,
                steps: [
                    {
                        type: 'log',
                        name: 'Nested Repeat',
                        message: 'Nested',
                        repeatCount: 5
                    }
                ]
            };
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`Nested repeat (5x5=25) execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(500);
        });
    });

    describe('Nested Structure Performance', () => {
        it('should handle 3-level nesting efficiently', async () => {
            const config = createNestedSequence(3, 3); // 3^3 = 27 leaf steps
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`3-level nesting (27 steps) execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(1000);
        });

        it('should handle 4-level nesting efficiently', async () => {
            const config = createNestedSequence(4, 2); // 2^4 = 16 leaf steps
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`4-level nesting (16 steps) execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(1000);
        });

        it('should handle deep nesting (5 levels) without stack issues', async () => {
            const config = createNestedSequence(5, 2); // 2^5 = 32 leaf steps
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`5-level nesting (32 steps) execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(2000);
        });
    });

    describe('Event Emission Performance', () => {
        it('should emit events efficiently for large flows', async () => {
            const config = createLogSequence(100);
            spyOn(console, 'log');

            let eventCount = 0;
            const subscription = service.events$.subscribe(() => {
                eventCount++;
            });

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            subscription.unsubscribe();

            console.info(`Event emission: ${eventCount} events in ${executionTime.toFixed(2)}ms`);
            console.info(`Events per ms: ${(eventCount / executionTime).toFixed(2)}`);

            // Should emit at least 2 events per step (stepStart, stepEnd) + flow events
            expect(eventCount).toBeGreaterThanOrEqual(200);
        });

        it('should handle many subscribers efficiently', async () => {
            const config = createLogSequence(50);
            spyOn(console, 'log');

            // Create 10 subscribers
            const subscriptions = Array.from({ length: 10 }, () =>
                service.events$.subscribe(() => { })
            );

            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            subscriptions.forEach(s => s.unsubscribe());

            console.info(`50 steps with 10 subscribers: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(2000);
        });
    });

    describe('Context Resolution Performance', () => {
        it('should resolve values efficiently in large contexts', async () => {
            // Create a large context with many properties
            const context: FlowContext = {};
            for (let i = 0; i < 100; i++) {
                context[`prop${i}`] = `value${i}`;
                context[`nested${i}`] = { deep: { value: i } };
            }

            const config = {
                type: 'sequence',
                steps: Array.from({ length: 50 }, (_, i) => ({
                    type: 'log',
                    message: `$prop${i % 100} and $nested${i % 100}.deep.value`
                }))
            };
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config, context)
            );

            console.info(`50 steps with context resolution: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(2000);
        });

        it('should resolve dynamic repeatCount efficiently', async () => {
            const context: FlowContext = { count: 20 };

            const config = {
                type: 'sequence',
                steps: Array.from({ length: 10 }, (_, i) => ({
                    type: 'log',
                    message: `Step ${i}`,
                    repeatCount: '$count'
                }))
            };
            spyOn(console, 'log');

            const executionTime = await measureExecutionTime(() =>
                service.run(config, context)
            );

            console.info(`Dynamic repeatCount (10x20=200 steps): ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(3000);
        });
    });

    describe('Memory Efficiency', () => {
        it('should not accumulate excessive memory during long sequences', async () => {
            const config = createLogSequence(500);
            spyOn(console, 'log');

            // Note: This is a basic test - true memory profiling requires external tools
            const executionTime = await measureExecutionTime(() =>
                service.run(config)
            );

            console.info(`500 steps execution time: ${executionTime.toFixed(2)}ms`);
            expect(executionTime).toBeLessThan(10000); // 10 seconds max
        });
    });

    describe('Throughput Benchmarks', () => {
        it('should benchmark steps per second', async () => {
            const stepCounts = [10, 50, 100, 200];
            const results: { count: number; stepsPerSecond: number }[] = [];
            spyOn(console, 'log');

            for (const count of stepCounts) {
                const config = createLogSequence(count);
                const time = await measureExecutionTime(() => service.run(config));
                const stepsPerSecond = (count / time) * 1000;
                results.push({ count, stepsPerSecond });
            }

            console.info('Throughput benchmark results:');
            results.forEach(r => {
                console.info(`  ${r.count} steps: ${r.stepsPerSecond.toFixed(0)} steps/second`);
            });

            // Expect reasonable throughput (at least 50 steps/second)
            const avgThroughput = results.reduce((sum, r) => sum + r.stepsPerSecond, 0) / results.length;
            expect(avgThroughput).toBeGreaterThan(50);
        });
    });
});
