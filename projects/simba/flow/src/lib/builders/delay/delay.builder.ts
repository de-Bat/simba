import { Injectable } from '@angular/core';
import { StepBuilder } from '../../models/step-builder.interface';
import { Step } from '../../models/step.interface';
import { DelayStep } from './delay.step';

@Injectable({
    providedIn: 'root'
})
export class DelayBuilder implements StepBuilder {
    type = 'delay';
    label = 'Delay';
    icon = 'schedule';
    headerColor = '#FF9800';

    build(config: any): Step {
        return new DelayStep(config.ms || 1000);
    }

    createDefaultConfig(): any {
        return {
            type: 'delay',
            name: '',
            repeatCount: 1,
            params: {},
            ms: 1000
        };
    }
}
