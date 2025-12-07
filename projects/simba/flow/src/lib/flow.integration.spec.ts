import { TestBed } from '@angular/core/testing';
import { FlowService } from './flow.service';
import { SimbaFlowModule } from './flow.module';

describe('Flow Integration', () => {
    let service: FlowService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [SimbaFlowModule]
        });
        service = TestBed.inject(FlowService);
    });

    it('should run a sequence of steps', async () => {
        const logSpy = spyOn(console, 'log');
        const config = {
            type: 'sequence',
            steps: [
                { type: 'log', message: 'Step 1' },
                { type: 'delay', ms: 100 },
                { type: 'log', message: 'Step 2' }
            ]
        };

        await service.run(config);

        expect(logSpy).toHaveBeenCalledWith('Step 1');
        expect(logSpy).toHaveBeenCalledWith('Step 2');
        expect(logSpy).toHaveBeenCalledTimes(2);
    });
});
