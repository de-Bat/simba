import { GenerationContext, GeneratorOptions, ValueGenerator } from '../models';

export class JsonGenerator implements ValueGenerator {
    name = 'json';

    generate(options: GeneratorOptions, context: GenerationContext): any {
        // Usage: {{json: $var}} or {{json($var)}}
        // If template is present, use that, else params.
        let target = options.template || options.params;

        // Resolve variables first? 
        // Usually we want the OBJECT itself, not the string representation if we are stringifying.
        // But options.resolver returns string.
        // If we want the raw object from context, we need to extract it manually if target looks like a var.

        // Problem: resolver converts everything to string.
        // Solution: If target matches exactly a variable path, look it up directly.

        const varMatch = target.trim().match(/^\$([a-zA-Z0-9_.]+)$/);
        if (varMatch) {
            // It's a direct variable reference
            const path = varMatch[1];
            // Check registry? We don't have access to registry here easily unless passed or we use context if we trust path extractor is standard.
            // But we know 'context' is passed.
            // The default extractor logic is simple: split by dot.
            // Let's replicate simple extraction or inject extractor? 
            // Generators should just receive what they need. 
            // For now, let's look in context directly.
            const keys = path.split('.');
            let current = context;
            for (const key of keys) {
                if (current == null) break;
                current = current[key];
            }
            return JSON.stringify(current);
        }

        // Otherwise, resolve as string and maybe re-stringify? 
        // Parsing?
        // If user wants to PARSE json: {{parse-json: ...}} - maybe separate name?
        // Let's assume 'json' = stringify.

        // If it's an expression, resolve it, then stringify?
        const resolved = options.resolver(target, context);
        try {
            // If resolved is already a value, stringify it?
            // But resolved is string. JSON.stringify("foo") -> ""foo""
            return resolved;
        } catch {
            return resolved;
        }
    }
}
