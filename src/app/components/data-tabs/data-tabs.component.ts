import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-data-tabs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './data-tabs.component.html',
  styleUrl: './data-tabs.component.scss'
})
export class DataTabsComponent {
  rawText = input.required<string>();
  filteredPermissions = input.required<any[]>();
  permissionKeys = input.required<string[]>();
  paginatedPermissions = input.required<any[]>();
  searchQuery = input.required<string>();
  pageSize = input.required<number>();
  currentPage = input.required<number>();
  totalPages = input.required<number>();
  activeTab = input.required<'list' | 'raw' | 'stats'>();

  rawSize = input.required<number>();
  gzipSize = input.required<number>();
  deflateSize = input.required<number>();
  savingsGzip = input.required<number>();
  savingsDeflate = input.required<number>();

  searchQueryChange = output<string>();
  pageSizeChange = output<number>();
  currentPageChange = output<number>();
  activeTabChange = output<'list' | 'raw' | 'stats'>();
  copyJson = output<void>();
  downloadJson = output<void>();

  isBoolean(val: any): boolean {
    return typeof val === 'boolean';
  }

  formatValue(val: any): string {
    if (val === null || val === undefined) return '';
    if (typeof val === 'object') {
      return JSON.stringify(val);
    }
    return String(val);
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  protected readonly Math = Math;
}
