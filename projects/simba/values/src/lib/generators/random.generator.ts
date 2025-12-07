import { GenerationContext, GeneratorOptions, ValueGenerator } from '../models';

export class RandomNumberGenerator implements ValueGenerator {
    name = 'rand-num';

    generate(options: GeneratorOptions, context: GenerationContext): any {
        // Expect params like "3, 50"
        const args = options.params.split(',').map(s => parseFloat(s.trim()));
        const min = args[0] || 0;
        const max = args[1] || 100;

        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
}

export class RandomStringGenerator implements ValueGenerator {
    name = 'rand-str';

    generate(options: GeneratorOptions, context: GenerationContext): any {
        // Expect params like "10" (length)
        const length = parseInt(options.params, 10) || 10;
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
}
