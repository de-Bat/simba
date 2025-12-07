import { Injectable } from '@angular/core';
import { StepBuilder } from '../../models/step-builder.interface';
import { Step } from '../../models/step.interface';
import { SequenceStep } from './sequence.step';
import { StepBuilderRegistryService } from '../../services/step-builder-registry.service';

@Injectable({
    providedIn: 'root'
})
export class SequenceBuilder implements StepBuilder {
    type = 'sequence';
    label = 'Sequence';
    icon = 'playlist_play';
    headerColor = '#4CAF50';

    constructor(private registry: StepBuilderRegistryService) { }

    build(config: any): Step {
        const steps: Step[] = [];
        if (Array.isArray(config.steps)) {
            for (const stepConfig of config.steps) {
                const builder = this.registry.get(stepConfig.type);
                if (builder) {
                    const step = builder.build(stepConfig);
                    (step as any).config = stepConfig;
                    steps.push(step);
                } else {
                    console.warn(`No builder found for type: ${stepConfig.type}`);
                }
            }
        }
        return new SequenceStep(steps, config.repeatCount || 1);
    }

    createDefaultConfig(): any {
        return {
            type: 'sequence',
            name: '',
            repeatCount: 1,
            params: {},
            steps: []
        };
    }
}
