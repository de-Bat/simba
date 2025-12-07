import { TestBed } from '@angular/core/testing';
import { ValuesService } from './values.service';
import { ValuesRegistryService } from './registries/values-registry.service';
import { PathExtractor } from './extractors/path.extractor';
import { RandomNumberGenerator, RandomStringGenerator } from './generators/random.generator';
import { MathGenerator } from './generators/math.generator';
import { FormatGenerator } from './generators/format.generator';
import { CustomGenerator } from './generators/custom.generator';
import { JsonGenerator } from './generators/json.generator';
import { GenerationContext } from './models';

/**
 * Performance tests for ValuesService (Value Evaluation)
 * 
 * These tests measure execution time and performance characteristics
 * of the value evaluation system under various scenarios.
 */
describe('Values Evaluation Performance', () => {
    let service: ValuesService;
    let registry: ValuesRegistryService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                ValuesService,
                ValuesRegistryService
            ]
        });
        service = TestBed.inject(ValuesService);
        registry = TestBed.inject(ValuesRegistryService);

        // Register all standard generators and extractors
        registry.registerDefaultExtractor(new PathExtractor());
        registry.registerGenerator(new RandomNumberGenerator());
        registry.registerGenerator(new RandomStringGenerator());
        registry.registerGenerator(new MathGenerator());
        registry.registerGenerator(new FormatGenerator());
        registry.registerGenerator(new CustomGenerator());
        registry.registerGenerator(new JsonGenerator());
    });

    /**
     * Helper function to measure execution time
     */
    function measureExecutionTime(fn: () => void, iterations: number = 1): number {
        const start = performance.now();
        for (let i = 0; i < iterations; i++) {
            fn();
        }
        const end = performance.now();
        return end - start;
    }

    /**
     * Helper to create a context with many properties
     */
    function createLargeContext(size: number): GenerationContext {
        const context: GenerationContext = {};
        for (let i = 0; i < size; i++) {
            context[`prop${i}`] = `value${i}`;
            context[`num${i}`] = i;
            context[`nested${i}`] = {
                level1: {
                    level2: {
                        value: `deep${i}`
                    }
                }
            };
        }
        return context;
    }

    describe('Simple Variable Extraction', () => {
        it('should extract simple variables efficiently', () => {
            const context = { name: 'Simba', version: 1, active: true };
            const template = 'Name: $name, Version: $version';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 simple extractions: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per extraction`);

            expect(time).toBeLessThan(500); // 1000 ops in under 500ms
        });

        it('should extract nested variables efficiently', () => {
            const context = {
                user: {
                    profile: {
                        settings: {
                            theme: 'dark'
                        }
                    }
                }
            };
            const template = 'Theme: $user.profile.settings.theme';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 nested extractions: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per extraction`);

            expect(time).toBeLessThan(500);
        });

        it('should handle multiple variables in one template efficiently', () => {
            const context = createLargeContext(50);
            const template = 'Values: $prop0, $prop1, $prop2, $num3, $num4, $nested5.level1.level2.value';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 multi-variable extractions: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per extraction`);

            expect(time).toBeLessThan(1000);
        });

        it('should scale with context size', () => {
            const sizes = [10, 50, 100, 500];
            const results: { size: number; time: number }[] = [];

            for (const size of sizes) {
                const context = createLargeContext(size);
                const template = `$prop${size - 1} and $nested${size - 1}.level1.level2.value`;

                const time = measureExecutionTime(() => {
                    service.process(template, context);
                }, 100);

                results.push({ size, time });
            }

            console.info('Context size scaling:');
            results.forEach(r => {
                console.info(`  ${r.size} props: ${r.time.toFixed(2)}ms for 100 ops`);
            });

            // Larger contexts should not cause exponential slowdown
            const time10 = results.find(r => r.size === 10)!.time;
            const time500 = results.find(r => r.size === 500)!.time;
            expect(time500).toBeLessThan(time10 * 10); // Max 10x slowdown for 50x context
        });
    });

    describe('Generator Execution', () => {
        it('should execute random number generator efficiently', () => {
            const template = '{{rand-num(1, 100)}}';

            const time = measureExecutionTime(() => {
                service.process(template);
            }, 1000);

            console.info(`1000 rand-num generations: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per generation`);

            expect(time).toBeLessThan(500);
        });

        it('should execute random string generator efficiently', () => {
            const template = '{{rand-str(16)}}';

            const time = measureExecutionTime(() => {
                service.process(template);
            }, 1000);

            console.info(`1000 rand-str generations: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per generation`);

            expect(time).toBeLessThan(500);
        });

        it('should execute math generator efficiently', () => {
            const context = { a: 10, b: 5 };
            const template = '{{math: $a * $b + 15 / 3}}';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 math evaluations: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per evaluation`);

            expect(time).toBeLessThan(1000);
        });

        it('should execute custom string functions efficiently', () => {
            const context = { name: 'simba' };
            const template = '{{custom: UPPER("$name")}}';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 custom function calls: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per call`);

            expect(time).toBeLessThan(1000);
        });

        it('should execute json generator efficiently', () => {
            const context = { obj: { id: 1, name: 'test', nested: { value: 42 } } };
            const template = '{{json: $obj}}';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 JSON serializations: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per serialization`);

            expect(time).toBeLessThan(500);
        });

        it('should execute format generator efficiently', () => {
            const context = { global: 'Global' };
            const template = '{{format(local:Local): $global - $local}}';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 format calls: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per call`);

            expect(time).toBeLessThan(1000);
        });
    });

    describe('Nested Generator Performance', () => {
        it('should handle nested generators efficiently', () => {
            const template = '{{math: {{rand-num(5,5)}} * 2 }}';

            const time = measureExecutionTime(() => {
                service.process(template);
            }, 1000);

            console.info(`1000 nested generator calls: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per call`);

            expect(time).toBeLessThan(1500);
        });

        it('should handle deeply nested generators', () => {
            // {{math: {{math: {{rand-num(1,1)}} + 1}} * 2}}
            const template = '{{math: {{math: {{rand-num(1,1)}} + 1}} * 2}}';

            const time = measureExecutionTime(() => {
                service.process(template);
            }, 500);

            console.info(`500 deeply nested generator calls: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 500).toFixed(4)}ms per call`);

            expect(time).toBeLessThan(2000);
        });

        it('should handle multiple generators in one template', () => {
            const template = 'Num: {{rand-num(1,10)}}, Str: {{rand-str(8)}}, Math: {{math: 5 + 5}}';

            const time = measureExecutionTime(() => {
                service.process(template);
            }, 1000);

            console.info(`1000 multi-generator calls: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per call`);

            expect(time).toBeLessThan(2000);
        });
    });

    describe('Complex Object Processing', () => {
        it('should process arrays efficiently', () => {
            const context = { val: 10 };
            const input = Array.from({ length: 20 }, (_, i) => `{{math: $val + ${i}}}`);

            const time = measureExecutionTime(() => {
                service.process(input, context);
            }, 100);

            console.info(`100 array processing (20 items): ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 100).toFixed(4)}ms per array`);

            expect(time).toBeLessThan(2000);
        });

        it('should process nested objects efficiently', () => {
            const context = { name: 'Simba', id: 5 };
            const input = {
                title: 'Project $name',
                meta: {
                    version: '{{math: $id + 1}}',
                    tags: ['tag-$id', '{{rand-str(4)}}'],
                    nested: {
                        deep: {
                            value: '$name-$id'
                        }
                    }
                }
            };

            const time = measureExecutionTime(() => {
                service.process(input, context);
            }, 500);

            console.info(`500 nested object processing: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 500).toFixed(4)}ms per object`);

            expect(time).toBeLessThan(2000);
        });

        it('should process large object structures', () => {
            const context = { base: 100 };
            const input: any = {};

            // Create object with 50 top-level keys
            for (let i = 0; i < 50; i++) {
                input[`field${i}`] = {
                    value: `{{math: $base + ${i}}}`,
                    label: `Label $base`,
                    nested: {
                        id: `{{rand-num(1,1000)}}`
                    }
                };
            }

            const time = measureExecutionTime(() => {
                service.process(input, context);
            }, 50);

            console.info(`50 large object processing (50 keys): ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 50).toFixed(4)}ms per object`);

            expect(time).toBeLessThan(5000);
        });
    });

    describe('Template Parsing Performance', () => {
        it('should parse templates without generators efficiently', () => {
            const template = 'This is a plain string with no variables or generators';

            const time = measureExecutionTime(() => {
                service.process(template);
            }, 10000);

            console.info(`10000 plain string parses: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 10000).toFixed(4)}ms per parse`);

            expect(time).toBeLessThan(500);
        });

        it('should handle escaped variables efficiently', () => {
            const context = { name: 'Simba' };
            const template = 'Real: $name, Escaped: \\$name, Real again: $name';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 escaped variable parses: ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 1000).toFixed(4)}ms per parse`);

            expect(time).toBeLessThan(500);
        });

        it('should handle long templates efficiently', () => {
            const context = createLargeContext(20);

            // Create a template with 100 variable references
            let template = '';
            for (let i = 0; i < 100; i++) {
                template += `Value ${i}: $prop${i % 20}, `;
            }

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 100);

            console.info(`100 long template parses (100 vars): ${time.toFixed(2)}ms`);
            console.info(`Average: ${(time / 100).toFixed(4)}ms per parse`);

            expect(time).toBeLessThan(2000);
        });
    });

    describe('Throughput Benchmarks', () => {
        it('should benchmark operations per second for simple extraction', () => {
            const context = { name: 'Simba' };
            const template = 'Hello $name';
            const iterations = 5000;

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, iterations);

            const opsPerSecond = (iterations / time) * 1000;
            console.info(`Simple extraction throughput: ${opsPerSecond.toFixed(0)} ops/second`);

            expect(opsPerSecond).toBeGreaterThan(1000); // At least 1000 ops/second
        });

        it('should benchmark operations per second for generator execution', () => {
            const template = '{{math: 10 + 5 * 2}}';
            const iterations = 2000;

            const time = measureExecutionTime(() => {
                service.process(template);
            }, iterations);

            const opsPerSecond = (iterations / time) * 1000;
            console.info(`Generator execution throughput: ${opsPerSecond.toFixed(0)} ops/second`);

            expect(opsPerSecond).toBeGreaterThan(500); // At least 500 ops/second
        });

        it('should benchmark operations per second for complex processing', () => {
            const context = createLargeContext(50);
            const input = {
                message: 'Hello $prop0',
                value: '{{math: $num1 + $num2}}',
                random: '{{rand-str(8)}}'
            };
            const iterations = 500;

            const time = measureExecutionTime(() => {
                service.process(input, context);
            }, iterations);

            const opsPerSecond = (iterations / time) * 1000;
            console.info(`Complex processing throughput: ${opsPerSecond.toFixed(0)} ops/second`);

            expect(opsPerSecond).toBeGreaterThan(100); // At least 100 ops/second
        });
    });

    describe('Edge Cases and Stress Tests', () => {
        it('should handle empty templates efficiently', () => {
            const time = measureExecutionTime(() => {
                service.process('');
            }, 10000);

            console.info(`10000 empty template parses: ${time.toFixed(2)}ms`);
            expect(time).toBeLessThan(200);
        });

        it('should handle undefined/null values in context', () => {
            const context = {
                defined: 'value',
                nullVal: null as any,
                undefinedVal: undefined as any
            };
            const template = '$defined $nullVal $undefinedVal $missing';

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 1000);

            console.info(`1000 missing value parses: ${time.toFixed(2)}ms`);
            expect(time).toBeLessThan(500);
        });

        it('should handle malformed generator syntax gracefully', () => {
            const templates = [
                '{{unknown-gen(1,2)}}',
                '{{malformed',
                '}}only end{{',
                '{{}}empty',
                '{{:noname}}'
            ];

            const time = measureExecutionTime(() => {
                templates.forEach(t => service.process(t));
            }, 200);

            console.info(`200 malformed template batches: ${time.toFixed(2)}ms`);
            expect(time).toBeLessThan(1000);
        });

        it('should handle very long variable paths', () => {
            let context: any = { a: {} };
            let current = context.a;
            let path = 'a';

            // Create 20-level deep nesting
            for (let i = 0; i < 20; i++) {
                current[`level${i}`] = {};
                current = current[`level${i}`];
                path += `.level${i}`;
            }
            current.value = 'deep';
            path += '.value';

            const template = `$${path}`;

            const time = measureExecutionTime(() => {
                service.process(template, context);
            }, 500);

            console.info(`500 deep path extractions (20 levels): ${time.toFixed(2)}ms`);
            expect(time).toBeLessThan(1000);
        });
    });
});
