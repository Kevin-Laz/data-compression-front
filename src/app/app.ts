import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import { UrlInputComponent } from './components/url-input/url-input.component';
import { MetricsCardsComponent } from './components/metrics-cards/metrics-cards.component';
import { SizeChartComponent } from './components/size-chart/size-chart.component';
import { DataTabsComponent } from './components/data-tabs/data-tabs.component';

async function calculateCompressedSize(text: string, format: 'gzip' | 'deflate'): Promise<number> {
  if (!text) return 0;
  try {
    const bytes = new TextEncoder().encode(text);
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      }
    }).pipeThrough(new CompressionStream(format));
    const response = new Response(stream);
    const blob = await response.blob();
    return blob.size;
  } catch (e) {
    console.error(`Compression error with ${format}:`, e);
    return 0;
  }
}

@Component({
  selector: 'app-root',
  imports: [
    CommonModule, 
    FormsModule, 
    UrlInputComponent, 
    MetricsCardsComponent, 
    SizeChartComponent, 
    DataTabsComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly http = inject(HttpClient);

  // Endpoint configuration
  url = signal('http://localhost:3000/api/v1/permissions');
  
  // State management
  loading = signal(false);
  error = signal<string | null>(null);
  latency = signal<number | null>(null);
  statusCode = signal<number | null>(null);
  statusText = signal<string | null>(null);
  
  // Data payload
  rawText = signal<string>('');
  gzipSize = signal<number>(0);
  deflateSize = signal<number>(0);

  // Search and Pagination
  searchQuery = signal<string>('');
  currentPage = signal<number>(1);
  pageSize = signal<number>(10);
  
  // Active Tab
  activeTab = signal<'list' | 'raw' | 'stats'>('list');

  // Computed size formatting helper
  rawSize = computed(() => {
    const text = this.rawText();
    return text ? new TextEncoder().encode(text).length : 0;
  });

  // Parse JSON data
  jsonData = computed(() => {
    const text = this.rawText();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (e) {
      return null;
    }
  });

  // Extract permission list from JSON
  permissions = computed<any[]>(() => {
    const data = this.jsonData();
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data.permissions && Array.isArray(data.permissions)) return data.permissions;
    if (typeof data === 'object') {
      // Find the first array property
      for (const key of Object.keys(data)) {
        if (Array.isArray(data[key])) {
          return data[key];
        }
      }
    }
    return [];
  });

  // Filter permission list based on search query
  filteredPermissions = computed(() => {
    const list = this.permissions();
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return list;
    return list.filter(p => {
      if (typeof p === 'string') {
        return p.toLowerCase().includes(query);
      }
      return JSON.stringify(p).toLowerCase().includes(query);
    });
  });

  // Unique keys for rendering columns dynamically
  permissionKeys = computed<string[]>(() => {
    const list = this.filteredPermissions();
    if (list.length === 0) return [];
    const first = list[0];
    if (typeof first !== 'object' || first === null) return [];
    
    const keys = new Set<string>();
    const limit = Math.min(list.length, 10);
    for (let i = 0; i < limit; i++) {
      const item = list[i];
      if (typeof item === 'object' && item !== null) {
        Object.keys(item).forEach(k => keys.add(k));
      }
    }
    return Array.from(keys);
  });

  // Pagination logic
  totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredPermissions().length / this.pageSize()));
  });

  paginatedPermissions = computed(() => {
    const list = this.filteredPermissions();
    const start = (this.currentPage() - 1) * this.pageSize();
    const end = start + this.pageSize();
    return list.slice(start, end);
  });

  // Savings percentages
  savingsGzip = computed(() => {
    const raw = this.rawSize();
    const gzipped = this.gzipSize();
    if (raw === 0) return 0;
    return ((raw - gzipped) / raw) * 100;
  });

  savingsDeflate = computed(() => {
    const raw = this.rawSize();
    const deflated = this.deflateSize();
    if (raw === 0) return 0;
    return ((raw - deflated) / raw) * 100;
  });

  // Update query and reset page
  updateSearchQuery(query: string) {
    this.searchQuery.set(query);
    this.currentPage.set(1);
  }

  // Fetch data
  async fetchPermissions() {
    const fetchUrl = this.url().trim();
    if (!fetchUrl) {
      this.error.set('Por favor, ingresa una URL válida.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.latency.set(null);
    this.statusCode.set(null);
    this.statusText.set(null);

    const startTime = performance.now();

    try {
      // Fetch as text to preserve exact bytes and format
      this.http.get(fetchUrl, { responseType: 'text', observe: 'response' }).subscribe({
        next: async (response) => {
          const endTime = performance.now();
          this.latency.set(Math.round(endTime - startTime));
          this.statusCode.set(response.status);
          this.statusText.set(response.statusText || 'OK');
          
          const body = response.body || '';
          this.rawText.set(body);

          // Calculate compressed sizes asynchronously
          const sizeGzip = await calculateCompressedSize(body, 'gzip');
          this.gzipSize.set(sizeGzip);

          const sizeDeflate = await calculateCompressedSize(body, 'deflate');
          this.deflateSize.set(sizeDeflate);

          this.loading.set(false);
          this.currentPage.set(1);
        },
        error: async (err) => {
          const endTime = performance.now();
          this.latency.set(Math.round(endTime - startTime));
          this.statusCode.set(err.status || 0);
          this.statusText.set(err.statusText || 'Error de Red / CORS');
          
          console.error('Error fetching permissions:', err);
          this.error.set(
            `Error al conectar con el servidor: ${err.message || 'Verifica que el servicio esté corriendo en ' + fetchUrl + ' y que CORS esté habilitado.'}`
          );
          this.loading.set(false);
        }
      });
    } catch (e: any) {
      this.loading.set(false);
      this.error.set(`Excepción ocurrida: ${e.message || e}`);
    }
  }

  // Action helpers
  copyToClipboard() {
    const text = this.rawText();
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      alert('¡JSON copiado al portapapeles!');
    }).catch(err => {
      console.error('No se pudo copiar el JSON:', err);
    });
  }

  downloadJson() {
    const text = this.rawText();
    if (!text) return;
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'permissions_response.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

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

  protected readonly Math = Math;
}
