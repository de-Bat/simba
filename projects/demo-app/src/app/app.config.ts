import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideSimbaFlow } from '@simba/flow';
import { provideSimbaValues } from '@simba/values';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideSimbaFlow(),
    provideSimbaValues()
  ]
};
