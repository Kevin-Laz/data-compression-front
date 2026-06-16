import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-url-input',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './url-input.component.html',
  styleUrl: './url-input.component.scss'
})
export class UrlInputComponent {
  url = input.required<string>();
  loading = input.required<boolean>();
  statusCode = input<number | null>(null);
  statusText = input<string | null>(null);
  latency = input<number | null>(null);
  elementCount = input<number>(0);

  urlChange = output<string>();
  fetch = output<void>();
}
