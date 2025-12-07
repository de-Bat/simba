import { Component } from '@angular/core';
import { SimbaFlowModule } from '@simba/flow';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [SimbaFlowModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'Flow Builder Demo';
}
