import { EnvironmentProviders, makeEnvironmentProviders, ENVIRONMENT_INITIALIZER, inject } from '@angular/core';
import { StepBuilderRegistryService } from './services/step-builder-registry.service';
import { SequenceBuilder } from './builders/sequence/sequence.builder';
import { LogBuilder } from './builders/log/log.builder';
import { DelayBuilder } from './builders/delay/delay.builder';

export function provideSimbaFlow(): EnvironmentProviders {
    return makeEnvironmentProviders([
        StepBuilderRegistryService,
        SequenceBuilder,
        LogBuilder,
        DelayBuilder,
        {
            provide: ENVIRONMENT_INITIALIZER,
            multi: true,
            useValue: () => {
                const registry = inject(StepBuilderRegistryService);
                const sequence = inject(SequenceBuilder);
                const log = inject(LogBuilder);
                const delay = inject(DelayBuilder);

                registry.register(sequence);
                registry.register(log);
                registry.register(delay);
            }
        }
    ]);
}
