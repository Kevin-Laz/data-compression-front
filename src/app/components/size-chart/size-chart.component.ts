import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-size-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './size-chart.component.html',
  styleUrl: './size-chart.component.scss'
})
export class SizeChartComponent {
  rawSize = input.required<number>();
  gzipSize = input.required<number>();
  deflateSize = input.required<number>();

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}
