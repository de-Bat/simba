import { Injectable } from '@angular/core';
import { StepBuilder } from '../../models/step-builder.interface';
import { Step } from '../../models/step.interface';
import { LogStep } from './log.step';

@Injectable({
    providedIn: 'root'
})
export class LogBuilder implements StepBuilder {
    type = 'log';
    label = 'Log Message';
    icon = 'message';
    headerColor = '#2196F3';

    build(config: any): Step {
        return new LogStep(config.message || '');
    }

    createDefaultConfig(): any {
        return {
            type: 'log',
            name: '',
            repeatCount: 1,
            params: {},
            message: 'Hello World'
        };
    }
}
