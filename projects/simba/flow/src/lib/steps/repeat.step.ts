
import { Step } from '../models/step.interface';
import { FlowContext } from '../models/flow-context.interface';

export class RepeatStep implements Step {
    constructor(private innerStep: Step, private repeatCount: number) { }

    async execute(context: FlowContext): Promise<void> {
        for (let i = 0; i < this.repeatCount; i++) {
            if (context.executionControl) {
                await context.executionControl.checkPause();
            }
            await this.innerStep.execute(context);
        }
    }
}
