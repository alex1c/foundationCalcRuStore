import {
	formatExportPdfHtml,
	formatExportTextReport,
	type ExportReport,
} from '@/export'

const sampleReport: ExportReport = {
	title: 'Расчёт фундамента',
	sections: [
		{ heading: 'Входные данные', lines: ['Тип: ленточный', 'Длина: 36 м'] },
		{ heading: 'Результат', lines: ['Бетон с запасом: 23,76 м³'] },
	],
	footerNote: 'Калькулятор фундамента',
	footerLink: {
		label: 'Скачать приложение в RuStore',
		url: 'https://www.rustore.ru/catalog/app/com.calculatorplatform.foundation',
	},
}

describe('export formatters', () => {
	it('formats plain text without recalculating', () => {
		const text = formatExportTextReport(sampleReport)
		expect(text).toContain('Расчёт фундамента')
		expect(text).toContain('Тип: ленточный')
		expect(text).toContain('Бетон с запасом: 23,76 м³')
		expect(text).toContain('Калькулятор фундамента')
		expect(text).toContain(
			'Скачать приложение в RuStore: https://www.rustore.ru/catalog/app/com.calculatorplatform.foundation',
		)
	})

	it('formats HTML with escaped content', () => {
		const html = formatExportPdfHtml({
			title: 'A < B & C',
			sections: [{ lines: ['1 < 2'] }],
		})
		expect(html).toContain('A &lt; B &amp; C')
		expect(html).toContain('1 &lt; 2')
		expect(html).not.toContain('A < B')
	})

	it('renders the app URL as a clickable PDF link', () => {
		const html = formatExportPdfHtml(sampleReport)
		expect(html).toContain(
			'href="https://www.rustore.ru/catalog/app/com.calculatorplatform.foundation"',
		)
		expect(html).toContain('Скачать приложение в RuStore</a>')
	})
})
