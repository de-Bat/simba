import { Step } from '../../models/step.interface';
import { FlowContext } from '../../models/flow-context.interface';

export class LogStep implements Step {
    constructor(private message: string) { }

    async execute(context: FlowContext): Promise<void> {
        const message = context.resolve ? context.resolve(this.message) : this.message;
        console.log(message);
    }
}
