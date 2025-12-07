import { GenerationContext, GeneratorOptions, ValueGenerator } from '../models';

export class MathGenerator implements ValueGenerator {
    name = 'math';

    generate(options: GeneratorOptions, context: GenerationContext): any {
        // 1. Resolve variables in the expression
        // The expression might be in params (if math($a + $b)) or template (if math: $a + $b)
        // User example: {{math: $param1 % $params.divider}} -> matches template
        let expression = options.template || options.params;

        if (!expression) return '';

        // Resolve any {{...}} or $vars inside the expression first
        // Since ValuesService processes INNER blocks first, {{...}} are likely already done.
        // But $vars are resolved AFTER the generator loop in ValuesService usually, 
        // BUT we need them resolved NOW to calculate.
        expression = options.resolver(expression, context);

        try {
            // Basic sanitization or environment setup?
            // Expose TOSTR, TONUM helper
            // We assume the resolved expression is valid JS code, e.g. "5 % 2"

            const func = new Function('TOSTR', 'TONUM', 'Math', `return (${expression});`);

            const TOSTR = (v: any) => String(v);
            const TONUM = (v: any) => Number(v);

            return func(TOSTR, TONUM, Math);
        } catch (e) {
            console.error('Math Eval Error', e);
            return NaN;
        }
    }
}
