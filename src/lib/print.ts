/**
 * Universal print helper for printing receipts, reports, invoices, and ledgers in web app / Electron.
 */

export function printHtmlContent(title: string, htmlContent: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html dir="rtl">
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <style>
          @page { size: auto; margin: 10mm; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            font-size: 12px;
            line-height: 1.5;
            color: #000;
            background: #fff;
            margin: 0;
            padding: 10px;
          }
          * { box-sizing: border-box; }
          .print-hidden, button, .btn, .no-print { display: none !important; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
          th, td { border-bottom: 1px solid #ddd; padding: 6px 8px; text-align: right; }
          th { font-weight: bold; background-color: #f9f9f9; }
          .text-center { text-align: center; }
          .text-left { text-align: left; }
          .text-right { text-align: right; }
          .font-bold { font-weight: bold; }
          .font-mono { font-family: monospace; }
          .flex { display: flex; }
          .justify-between { justify-content: space-between; }
          .space-y-2 > * + * { margin-top: 6px; }
          .space-y-1.5 > * + * { margin-top: 4px; }
          .space-y-1 > * + * { margin-top: 2px; }
          .border-b { border-bottom: 1px solid #ddd; }
          .border-t { border-top: 1px solid #ddd; }
          hr { border: 0; border-top: 1px dashed #ccc; margin: 12px 0; }
          .text-rose-600 { color: #b91c1c; }
          .text-emerald-700, .text-emerald-600 { color: #047857; }
          .text-zinc-400, .text-zinc-500 { color: #52525b; }
          .text-zinc-900, .text-zinc-950 { color: #000; }
        </style>
      </head>
      <body>
        ${htmlContent}
      </body>
    </html>
  `);
  doc.close();

  iframe.contentWindow?.focus();
  setTimeout(() => {
    iframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1500);
  }, 300);
}

export function printElementById(elementId: string, title: string = 'طباعة') {
  const el = document.getElementById(elementId);
  if (!el) return;
  printHtmlContent(title, el.innerHTML);
}
