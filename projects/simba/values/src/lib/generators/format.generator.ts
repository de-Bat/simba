import { GenerationContext, GeneratorOptions, ValueGenerator } from '../models';

export class FormatGenerator implements ValueGenerator {
    name = 'format';

    generate(options: GeneratorOptions, context: GenerationContext): any {
        const params = options.params;
        const template = options.template;

        if (!template) return '';

        // Parse Params: "key:val, key2:val"
        // Handle simple CSV where values might contain colons? 
        // naive split by ',' might break "val: 'a,b'".
        // For now, simple split by assuming standard input.

        // We also need to resolve variables inside params? 
        // e.g. format(key: $val)
        // Yes.

        const resolvedParams = options.resolver(params, context);
        const localContext: GenerationContext = { ...context };

        resolvedParams.split(',').forEach((pair: string) => {
            const [key, ...values] = pair.split(':');
            if (key && values.length > 0) {
                // Join back in case value had colons (e.g. url: http://...)
                const val = values.join(':').trim();
                localContext[key.trim()] = val;
            }
        });

        // Resolve the template with the merged context
        // This handles recursive {{...}} and $vars inside the template
        return options.resolver(template, localContext);
    }
}
