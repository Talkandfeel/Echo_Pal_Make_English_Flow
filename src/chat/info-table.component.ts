import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';

interface TableData {
  headers: string[];
  rows: string[][];
  footnote: string | null;
}

@Component({
  selector: 'app-info-table',
  template: `
    @if (parsedTable(); as table) {
      <div class="bg-white p-6 rounded-lg shadow-md border border-zinc-200">
        <h3 class="font-bold text-xl mb-4 text-stone-800 text-center">{{ tableTitle() }}</h3>
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-zinc-100 border-b-2 border-zinc-200">
                  @for (header of table.headers; track $index) {
                    <th class="p-3 text-sm font-semibold text-zinc-800 uppercase tracking-wider">{{ header }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of table.rows; track $index) {
                  <tr class="border-b border-zinc-200 last:border-b-0 hover:bg-zinc-50">
                    @for (cell of row; track $index) {
                      <td class="p-3 text-zinc-800">{{ cell }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
        </div>
        @if (table.footnote) {
          <p class="text-base text-zinc-700 mt-4 italic">{{ table.footnote }}</p>
        }
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoTableComponent {
  tableTitle = input.required<string>();
  tableMarkdown = input.required<string>();

  parsedTable = computed<TableData | null>(() => {
    const markdown = this.tableMarkdown();
    if (!markdown) return null;

    const lines = markdown.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const footnoteLine = lines.find(l => l.startsWith('*'));
    const tableLines = lines.filter(l => !l.startsWith('*'));

    const headers = tableLines[0].split('|').map(h => h.trim()).filter(Boolean);
    
    const rows = tableLines.slice(2).map(line => 
      line.split('|').map(cell => cell.trim()).filter(Boolean)
    );
    
    const footnote = footnoteLine ? footnoteLine.substring(1).trim() : null;

    return { headers, rows, footnote };
  });
}