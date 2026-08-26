# Sharing and reports

Pipeline:

```
presenter → ExportReport → formatExportTextReport / formatExportPdfHtml → ShareService
```

`ExportReport` shape:

```ts
{
  title: string
  sections: { heading?: string; lines: string[] }[]
  footerNote?: string
}
```

No domain recalculation in Share/PDF layers.
Stub demonstrates the plumbing via `buildStubExportReport`.
