export interface FlowEvent {
    type: 'flowStart' | 'flowEnd' | 'stepStart' | 'stepEnd';
    stepType?: string;
    stepConfig?: any;
    timestamp: number;
    error?: any;
}
