import { Step } from '../../models/step.interface';
import { FlowContext } from '../../models/flow-context.interface';

export class DelayStep implements Step {
    constructor(private ms: number | string) { }

    async execute(context: FlowContext): Promise<void> {
        let ms = this.ms;
        if (context.resolve && (typeof ms === 'string')) {
            const val = context.resolve(ms);
            ms = parseInt(val, 10);
            if (isNaN(ms)) ms = 1000;
        }
        return new Promise(resolve => setTimeout(resolve, Number(ms)));
    }
}
