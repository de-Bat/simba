import { NgModule, ModuleWithProviders } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ValuesService } from './values.service';
import { ValuesRegistryService } from './registries/values-registry.service';
import { PathExtractor } from './extractors/path.extractor';
import { RandomNumberGenerator, RandomStringGenerator } from './generators/random.generator';
import { MathGenerator } from './generators/math.generator';
import { FormatGenerator } from './generators/format.generator';
import { CustomGenerator } from './generators/custom.generator';
import { JsonGenerator } from './generators/json.generator';

@NgModule({
    imports: [CommonModule],
    providers: [
        ValuesService,
        ValuesRegistryService
    ]
})
export class SimbaValuesModule {
    constructor(registry: ValuesRegistryService) {
        // Register default features
        registry.registerDefaultExtractor(new PathExtractor());

        registry.registerGenerator(new RandomNumberGenerator());
        registry.registerGenerator(new RandomStringGenerator());
        registry.registerGenerator(new MathGenerator());
        registry.registerGenerator(new FormatGenerator());
        registry.registerGenerator(new CustomGenerator());
        registry.registerGenerator(new JsonGenerator());
    }

    static forRoot(): ModuleWithProviders<SimbaValuesModule> {
        return {
            ngModule: SimbaValuesModule,
            providers: [
                ValuesService,
                ValuesRegistryService
            ]
        };
    }
}
