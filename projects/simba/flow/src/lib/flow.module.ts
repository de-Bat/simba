import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { provideSimbaFlow } from './flow.provider';
import { FlowBuilderComponent } from './components/flow-builder/flow-builder.component';
import { FlowStepComponent } from './components/flow-step/flow-step.component';
import { FlowViewerComponent } from './components/flow-viewer/flow-viewer.component';
import { FlowRunnerComponent } from './components/flow-runner/flow-runner.component';

@NgModule({
    declarations: [
        FlowBuilderComponent,
        FlowStepComponent,
        FlowViewerComponent,
        FlowRunnerComponent
    ],
    imports: [
        CommonModule,
        FormsModule,
        DragDropModule
    ],
    exports: [
        FlowBuilderComponent,
        FlowStepComponent,
        FlowViewerComponent,
        FlowRunnerComponent
    ],
    providers: [provideSimbaFlow()]
})
export class SimbaFlowModule { }
