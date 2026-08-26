import {
	createDefaultForm,
	parseFoundationForm,
} from '../input/parse-foundation-form'

describe('parseFoundationForm', () => {
	it('builds strip total-length domain input from metre/mm drafts', () => {
		const parsed = parseFoundationForm(createDefaultForm('strip'))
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
		expect(parsed.input.reinforcement.longitudinalBarCount).toBe(4)
		expect(parsed.input.reinforcement.stirrupSpacingMm).toBe(200)
	})

	it('builds rectangular-outer strip input without inventing walls', () => {
		const form = createDefaultForm('strip')
		form.stripMode = 'rectangular-outer'
		form.outerLengthM = '10'
		form.outerWidthM = '8'
		form.stripWidthMm = '400'
		form.stripHeightMm = '1500'

		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok || parsed.input.foundationType !== 'strip') {
			return
		}
		expect(parsed.input.geometry.mode).toBe('rectangular-outer')
		if (parsed.input.geometry.mode !== 'rectangular-outer') {
			return
		}
		expect(parsed.input.geometry.outerLengthMm).toBe(10_000)
		expect(parsed.input.geometry.outerWidthMm).toBe(8_000)
	})

	it('builds slab input with layers chip and edge cover', () => {
		const form = createDefaultForm('slab')
		form.slabThicknessMm = '300'
		form.slabLayers = '2'
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok || parsed.input.foundationType !== 'slab') {
			return
		}
		expect(parsed.input.geometry.thicknessMm).toBe(300)
		expect(parsed.input.reinforcement.layers).toBe(2)
	})

	it('builds circular column input and keeps ties out of required fields', () => {
		const form = createDefaultForm('column')
		form.columnShape = 'circular'
		form.columnDiameterMm = '400'
		form.columnTieDiameterMm = '' // ignored for circular
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok || parsed.input.foundationType !== 'column') {
			return
		}
		expect(parsed.input.geometry.shape).toBe('circular')
	})

	it('accepts comma decimals in metre fields', () => {
		const form = createDefaultForm('strip')
		form.totalLengthM = '36,5'
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok || parsed.input.foundationType !== 'strip') {
			return
		}
		if (parsed.input.geometry.mode !== 'total-length') {
			return
		}
		expect(parsed.input.geometry.totalLengthMm).toBe(36_500)
	})

	it('rejects incomplete comma drafts', () => {
		const form = createDefaultForm('strip')
		form.stripWidthMm = '400,'
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(false)
		if (!parsed.ok) {
			expect(parsed.errors.stripWidthMm).toBe('INVALID_FORMAT')
		}
	})

	it('parses custom reserve percent', () => {
		const form = createDefaultForm('slab')
		form.reservePreset = 'custom'
		form.reserveCustomPercent = '12,5'
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}
		expect(parsed.input.reservePercent).toBe(12.5)
	})
})
