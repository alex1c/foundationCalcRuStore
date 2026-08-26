import {
	DEFAULT_FOUNDATION_FORM,
	parseFoundationForm,
} from '../input/parse-foundation-form'

describe('parseFoundationForm', () => {
	it('accepts comma decimals for strip defaults', () => {
		const parsed = parseFoundationForm(DEFAULT_FOUNDATION_FORM)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}

		expect(parsed.input.foundationType).toBe('strip')
		if (parsed.input.foundationType !== 'strip') {
			return
		}

		expect(parsed.input.geometry.mode).toBe('total-length')
		if (parsed.input.geometry.mode !== 'total-length') {
			return
		}

		expect(parsed.input.geometry.totalLengthMm).toBe(36_000)
		expect(parsed.input.geometry.widthMm).toBe(400)
		expect(parsed.input.geometry.heightMm).toBe(1_500)
		expect(parsed.input.reservePercent).toBe(10)
	})

	it('rejects incomplete comma drafts', () => {
		const parsed = parseFoundationForm({
			...DEFAULT_FOUNDATION_FORM,
			stripWidthM: '0,',
		})
		expect(parsed.ok).toBe(false)
		if (!parsed.ok) {
			expect(parsed.errors.stripWidthM).toBe('INVALID_FORMAT')
		}
	})
})
