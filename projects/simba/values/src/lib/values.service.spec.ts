import { TestBed } from '@angular/core/testing';
import { ValuesService } from './values.service';
import { ValuesRegistryService } from './registries/values-registry.service';
import { PathExtractor } from './extractors/path.extractor';
import { RandomNumberGenerator, RandomStringGenerator } from './generators/random.generator';
import { MathGenerator } from './generators/math.generator';
import { FormatGenerator } from './generators/format.generator';
import { CustomGenerator } from './generators/custom.generator';
import { JsonGenerator } from './generators/json.generator';

describe('ValuesService', () => {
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

    // Manually register defaults for isolated testing
    registry.registerDefaultExtractor(new PathExtractor());
    registry.registerGenerator(new RandomNumberGenerator());
    registry.registerGenerator(new RandomStringGenerator());
    registry.registerGenerator(new MathGenerator());
    registry.registerGenerator(new FormatGenerator());
    registry.registerGenerator(new CustomGenerator());
    registry.registerGenerator(new JsonGenerator());
  });

  describe('Variable Extraction', () => {
    it('should extract simple variables', () => {
      const context = { name: 'Simba', version: 1 };
      const result = service.process('Hello $name v$version', context);
      expect(result).toBe('Hello Simba v1');
    });

    it('should extract nested variables', () => {
      const context = { user: { profile: { role: 'admin' } } };
      const result = service.process('User is $user.profile.role', context);
      expect(result).toBe('User is admin');
    });

    it('should handle missing variables gracefully (empty string)', () => {
      const context = {};
      const result = service.process('Value: $missing', context);
      expect(result).toBe('Value: ');
    });
  });

  describe('Generators', () => {
    it('should generate random numbers', () => {
      const result = service.process('{{rand-num(10, 10)}}');
      expect(result).toBe('10');
    });

    it('should support math expressions with variables', () => {
      const context = { a: 10, b: 2 };
      const result = service.process('{{math: $a * $b}}', context);
      if (result !== '20') console.error('MATH TEST FAILED. Result:', result);
      expect(result).toBe('20');
    });

    it('should support custom string functions', () => {
      const context = { name: 'simba' };
      // User must quote the variable if it evaluates to a string in JS expression
      const result = service.process('{{custom: UPPER("$name")}}', context);
      expect(result).toBe('SIMBA');
    });

    fit('should support format generator with context injection', () => {
      // "format" receives "key:value" params and uses them in template
      const context = { global: 'Global' };
      // {{format(local:Local): $global - $local}}
      const result = service.process('{{format(local:Local): $global - $local}}', context);
      expect(result).toBe('Global - Local');
    });

    it('should handle nested generators', () => {
      // Inner: resolve rand-num first -> "5"
      // Outer: math: 5 * 2 -> 10
      // Syntax: {{math: {{rand-num(5,5)}} * 2 }}
      const result = service.process('{{math: {{rand-num(5,5)}} * 2 }}');
      if (result !== '10') console.error('NESTED TEST FAILED. Result:', result);
      expect(result).toBe('10');
    });

    it('should serialize to json', () => {
      const context = { obj: { id: 1 } };
      const result = service.process('{{json: $obj}}', context);
      expect(result).toBe('{"id":1}');
    });

    it('should process arrays recursively', () => {
      const context = { val: 10 };
      const input = ['{{math: $val * 2}}', 'static', 123];
      const result = service.process(input, context);
      expect(result).toEqual(['20', 'static', 123]);
    });

    it('should process objects recursively', () => {
      const context = { name: 'Simba', id: 5 };
      const input = {
        title: 'Project $name',
        meta: {
          version: '{{math: $id + 1}}',
          tags: ['tag-$id']
        }
      };
      const result = service.process(input, context);
      expect(result).toEqual({
        title: 'Project Simba',
        meta: {
          version: '6',
          tags: ['tag-5']
        }
      });
    });


  });
});
