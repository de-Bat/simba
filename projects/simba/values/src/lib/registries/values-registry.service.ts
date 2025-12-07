import { Injectable } from '@angular/core';
import { ValueExtractor, ValueGenerator } from '../models';

@Injectable({
    providedIn: 'root'
})
export class ValuesRegistryService {
    private generators = new Map<string, ValueGenerator>();
    private defaultExtractor: ValueExtractor | null = null;

    constructor() { }

    registerGenerator(generator: ValueGenerator) {
        if (this.generators.has(generator.name)) {
            console.warn(`Generator ${generator.name} is being overwritten.`);
        }
        this.generators.set(generator.name, generator);
    }

    getGenerator(name: string): ValueGenerator | undefined {
        return this.generators.get(name);
    }

    getAllGenerators(): ValueGenerator[] {
        return Array.from(this.generators.values());
    }

    registerDefaultExtractor(extractor: ValueExtractor) {
        this.defaultExtractor = extractor;
    }

    getDefaultExtractor(): ValueExtractor | null {
        return this.defaultExtractor;
    }
}
