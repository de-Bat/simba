import { FlowContext } from './flow-context.interface';

export interface Step {
    execute(context: FlowContext): Promise<void>;
}
