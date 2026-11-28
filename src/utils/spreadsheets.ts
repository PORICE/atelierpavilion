const escapeCsvCell = (value: unknown): string => {
 const text = value === null || value === undefined ? '' : String(value);
 return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function buildCsv(rows: unknown[][]): string {
 return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function downloadCsv(filename: string, rows: unknown[][]): void {
 const blob = new Blob([`\uFEFF${buildCsv(rows)}`], {
 type: 'text/csv;charset=utf-8;',
 });
 const url = URL.createObjectURL(blob);
 const link = document.createElement('a');
 link.href = url;
 link.download = filename;
 document.body.appendChild(link);
 link.click();
 link.remove();
 window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function parseCsv(text: string): string[][] {
 const source = text.replace(/^\uFEFF/, '');
 const rows: string[][] = [];
 let row: string[] = [];
 let field = '';
 let inQuotes = false;

 for (let i = 0; i < source.length; i += 1) {
 const char = source[i];
 if (inQuotes) {
 if (char === '"' && source[i + 1] === '"') {
 field += '"';
 i += 1;
 } else if (char === '"') {
 inQuotes = false;
 } else {
 field += char;
 }
 } else if (char === '"') {
 inQuotes = true;
 } else if (char === ',') {
 row.push(field);
 field = '';
 } else if (char === '\n') {
 row.push(field);
 rows.push(row);
 row = [];
 field = '';
 } else if (char !== '\r') {
 field += char;
 }
 }

 if (field.length > 0 || row.length > 0) {
 row.push(field);
 rows.push(row);
 }

 return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}
