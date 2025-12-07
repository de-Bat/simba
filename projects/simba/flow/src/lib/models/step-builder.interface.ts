import { Step } from './step.interface';

export interface StepBuilder {
    type: string;
    label: string; // Display name
    icon?: string; // Icon (emoji or icon class)
    headerColor?: string; // Header color
    build(config: any): Step;
    createDefaultConfig(): any; // Factory for default config
}
