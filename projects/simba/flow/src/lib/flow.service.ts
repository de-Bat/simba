import { Injectable } from '@angular/core';
import { StepBuilderRegistryService } from './services/step-builder-registry.service';
import { ValuesService } from '@simba/values';
import { FlowContext, FlowState, FlowStateRepeat } from './models/flow-context.interface';
import { FlowEvent } from './models/flow-event.interface';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FlowService {
  public events$ = new Subject<FlowEvent>();

  constructor(
    private registry: StepBuilderRegistryService,
    private valuesService: ValuesService
  ) { }

  async run(config: any, context: FlowContext = {}): Promise<void> {
    if (typeof config === 'string') {
      try {
        config = JSON.parse(config);
      } catch (e) {
        throw new Error('Invalid JSON string provided to FlowService');
      }
    }

    // Setup context emit if not provided
    if (!context.emit) {
      context.emit = (event: FlowEvent) => {
        this.events$.next(event);
      };
    }

    if (!context.resolve) {
      context.resolve = (value: any) => this.valuesService.process(value, context);
    }

    const builder = this.registry.get(config.type);
    if (!builder) {
      throw new Error(`No builder found for type: ${config.type}`);
    }

    context.emit({
      type: 'flowStart',
      stepType: config.type,
      stepConfig: config,
      timestamp: Date.now()
    });

    try {
      const step = builder.build(config);
      // Attach config to root step for consistency if needed, but SequenceStep handles children
      (step as any).config = config;

      const isSequence = config.type === 'sequence';
      let repeat = !isSequence && config.repeatCount ? config.repeatCount : 1;

      if (context.resolve && (typeof repeat === 'string')) {
        const val = context.resolve(repeat);
        repeat = parseInt(val, 10);
        if (isNaN(repeat)) repeat = 1;
      }

      // Initialize running step counter for the flow
      context['_runningStepCounter'] = 0;
      context['_totalStepsCalculated'] = 0;

      for (let r = 0; r < repeat; r++) {
        // Increment running counter for non-sequence root steps
        if (!isSequence) {
          context['_runningStepCounter'] = (context['_runningStepCounter'] || 0) + 1;
          if (!context['_totalStepsCalculated']) {
            context['_totalStepsCalculated'] = repeat;
          }
        }

        // Build repeatCount state for root-level step
        let repeatCountState: FlowStateRepeat | undefined = undefined;
        if (repeat > 1) {
          repeatCountState = {
            currentStepIteration: r + 1,
            currentStepTotalIterations: repeat
          };
        }

        // Set flowState before executing root step
        const flowState: FlowState = {
          currentStepNo: isSequence ? 0 : context['_runningStepCounter'],
          currentStepName: config.name || '',
          currentStepType: config.type || 'unknown',
          totalSteps: context['_totalStepsCalculated'] || repeat,
          repeatCount: repeatCountState
        };
        context.flowState = flowState;

        await step.execute(context);
      }

      context.emit({
        type: 'flowEnd',
        stepType: config.type,
        stepConfig: config,
        timestamp: Date.now()
      });
    } catch (error) {
      context.emit({
        type: 'flowEnd',
        stepType: config.type,
        stepConfig: config,
        timestamp: Date.now(),
        error
      });
      throw error;
    }
  }
}
