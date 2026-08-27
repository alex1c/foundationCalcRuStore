import {
	createDefaultForm,
	parseFoundationForm,
	parseFoundationPricingDraft,
	parseOptionalPrice,
	resolveCommercialBarLengthM,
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

	it('does not put pricing or commercial bar length into domain input', () => {
		const form = createDefaultForm('strip')
		form.commercialBarLengthPreset = '6'
		form.concretePricePerM3 = '7500'
		form.generalRebarPricePerKg = '80'
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}
		expect(parsed.input).not.toHaveProperty('commercialBarLengthM')
		expect(parsed.input).not.toHaveProperty('concretePricePerM3')
		expect(JSON.stringify(parsed.input)).not.toContain('7500')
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

describe('resolveCommercialBarLengthM', () => {
	it('resolves numeric presets', () => {
		const form = createDefaultForm('strip')
		form.commercialBarLengthPreset = '11.7'
		expect(resolveCommercialBarLengthM(form)).toBe(11.7)
	})

	it('parses custom length with comma decimals', () => {
		const form = createDefaultForm('strip')
		form.commercialBarLengthPreset = 'custom'
		form.commercialBarLengthCustomM = '11,7'
		expect(resolveCommercialBarLengthM(form)).toBe(11.7)
	})

	it('returns null for invalid custom length', () => {
		const form = createDefaultForm('strip')
		form.commercialBarLengthPreset = 'custom'
		form.commercialBarLengthCustomM = '12,'
		expect(resolveCommercialBarLengthM(form)).toBeNull()
	})
})

describe('parseOptionalPrice / parseFoundationPricingDraft', () => {
	it('treats empty price as omitted null', () => {
		expect(parseOptionalPrice('')).toEqual({ ok: true, value: null })
		expect(parseOptionalPrice('  ')).toEqual({ ok: true, value: null })
	})

	it('parses valid prices including zero', () => {
		expect(parseOptionalPrice('7500')).toEqual({ ok: true, value: 7500 })
		expect(parseOptionalPrice('0')).toEqual({ ok: true, value: 0 })
		expect(parseOptionalPrice('82,5')).toEqual({ ok: true, value: 82.5 })
	})

	it('returns error codes for invalid drafts', () => {
		expect(parseOptionalPrice('12,')).toEqual({
			ok: false,
			code: 'INVALID_FORMAT',
		})
	})

	it('collects pricing draft for presentation', () => {
		const form = createDefaultForm('strip')
		form.concretePricePerM3 = '7500'
		form.generalRebarPricePerKg = ''
		form.formworkPricePerM2 = 'bad'
		const draft = parseFoundationPricingDraft(form)
		expect(draft.concretePricePerM3).toBe(7500)
		expect(draft.generalRebarPricePerKg).toBeNull()
		expect(draft.formworkPricePerM2).toBeNull()
		expect(draft.errors.formworkPricePerM2).toBe('INVALID_FORMAT')
	})
})
