import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class FlowSelectionService {
    private selectionSubject = new Subject<any>();
    selection$ = this.selectionSubject.asObservable();

    select(step: any) {
        this.selectionSubject.next(step);
    }

    clear() {
        this.selectionSubject.next(null);
    }
}
