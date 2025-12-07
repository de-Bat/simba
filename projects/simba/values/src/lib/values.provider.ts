import { EnvironmentProviders, makeEnvironmentProviders, ENVIRONMENT_INITIALIZER, inject } from '@angular/core';
import { ValuesRegistryService } from './registries/values-registry.service';
import { ValuesService } from './values.service';
import { PathExtractor } from './extractors/path.extractor';
import { RandomNumberGenerator, RandomStringGenerator } from './generators/random.generator';
import { MathGenerator } from './generators/math.generator';
import { FormatGenerator } from './generators/format.generator';
import { CustomGenerator } from './generators/custom.generator';
import { JsonGenerator } from './generators/json.generator';

/**
 * Provides the SimbaValues services and registers all built-in generators and extractors.
 * Use this in your application's providers array when using standalone components.
 * 
 * @example
 * ```typescript
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     provideSimbaValues()
 *   ]
 * };
 * ```
 */
export function provideSimbaValues(): EnvironmentProviders {
    return makeEnvironmentProviders([
        ValuesRegistryService,
        ValuesService,
        {
            provide: ENVIRONMENT_INITIALIZER,
            multi: true,
            useValue: () => {
                const registry = inject(ValuesRegistryService);

                // Register default extractor
                registry.registerDefaultExtractor(new PathExtractor());

                // Register built-in generators
                registry.registerGenerator(new RandomNumberGenerator());
                registry.registerGenerator(new RandomStringGenerator());
                registry.registerGenerator(new MathGenerator());
                registry.registerGenerator(new FormatGenerator());
                registry.registerGenerator(new CustomGenerator());
                registry.registerGenerator(new JsonGenerator());

                console.log('SimbaValues initialized with', registry.getAllGenerators().length, 'generators');
            }
        }
    ]);
}
