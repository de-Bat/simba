import { GenerationContext, ValueExtractor } from '../models';

export class PathExtractor implements ValueExtractor {
    extract(path: string, context: GenerationContext): any {
        if (!context) return undefined;

        // Support simple property access and dot notation
        const keys = path.split('.');
        let current = context;

        for (const key of keys) {
            if (current === null || current === undefined) {
                return undefined;
            }
            current = current[key];
        }

        return current;
    }
}
