export interface GenerationContext {
    [key: string]: any;
}

export type ValueResolver = (value: any, context: GenerationContext) => any;

export interface GeneratorOptions {
    params: string; // The content inside parenthesis
    template: string; // The content after the colon
    fullMatch: string; // The complete string
    resolver: ValueResolver; // Callback to resolve variables or other patterns within the generator
}

export interface ValueGenerator {
    name: string;
    generate(options: GeneratorOptions, context: GenerationContext): any;
}

export interface ValueExtractor {
    extract(path: string, context: GenerationContext): any;
}
