import type { ExportReport } from './types'

/**
 * Formats an export report as plain text for the OS share sheet.
 * All strings are already human-facing — no domain recalculation.
 */
export function formatExportTextReport(report: ExportReport): string {
	const blocks: string[] = [report.title, '']

	for (const section of report.sections) {
		if (section.heading) {
			blocks.push(section.heading)
		}
		for (const line of section.lines) {
			blocks.push(line)
		}
		blocks.push('')
	}

	if (report.footerNote) {
		blocks.push(report.footerNote)
	}
	if (report.footerLink) {
		blocks.push(`${report.footerLink.label}: ${report.footerLink.url}`)
	}

	return `${blocks.join('\n').trim()}\n`
}
