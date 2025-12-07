import { GenerationContext, GeneratorOptions, ValueGenerator } from '../models';

export class CustomGenerator implements ValueGenerator {
    name = 'custom';

    generate(options: GeneratorOptions, context: GenerationContext): any {
        // Expect template to differ from standard math.
        // template: "CONCAT(TOSTR($params.paramnum), '_postfix', $param1)"

        let expression = options.template || options.params;
        if (!expression) return '';

        // Resolve vars
        expression = options.resolver(expression, context);

        try {
            // Create helper functions
            const HELPER_CONTEXT = {
                CONCAT: (...args: any[]) => args.join(''),
                UPPER: (s: any) => String(s).toUpperCase(),
                LOWER: (s: any) => String(s).toLowerCase(),
                TRIM: (s: any) => String(s).trim(),
                SUBSTR: (s: any, start: number, len?: number) => String(s).substring(start, len ? start + len : undefined),
                TOSTR: (v: any) => String(v),
                TONUM: (v: any) => Number(v),
                LEN: (s: any) => String(s).length
            };

            const keys = Object.keys(HELPER_CONTEXT);
            const values = Object.values(HELPER_CONTEXT);

            const func = new Function(...keys, `return ${expression};`);
            return func(...values);

        } catch (e) {
            console.error('Custom Gen Error', e);
            return `Error: ${(e as Error).message}`;
        }
    }
}
