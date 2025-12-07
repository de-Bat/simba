import { Injectable } from '@angular/core';
import { StepBuilder } from '../models/step-builder.interface';

@Injectable({
    providedIn: 'root'
})
export class StepBuilderRegistryService {
    private builders = new Map<string, StepBuilder>();

    register(builder: StepBuilder): void {
        this.builders.set(builder.type, builder);
    }

    get(type: string): StepBuilder | undefined {
        return this.builders.get(type);
    }

    getAll(): StepBuilder[] {
        return Array.from(this.builders.values());
    }
}
