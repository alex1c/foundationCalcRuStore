import { pluralizeRu, formatCountNoun } from '@/i18n/pluralize'

describe('pluralizeRu', () => {
	it('follows Russian plural rules for generic nouns', () => {
		expect(pluralizeRu(1, 'штука', 'штуки', 'штук')).toBe('штука')
		expect(pluralizeRu(2, 'штука', 'штуки', 'штук')).toBe('штуки')
		expect(pluralizeRu(5, 'штука', 'штуки', 'штук')).toBe('штук')
		expect(pluralizeRu(11, 'штука', 'штуки', 'штук')).toBe('штук')
		expect(pluralizeRu(21, 'штука', 'штуки', 'штук')).toBe('штука')
		expect(pluralizeRu(22, 'штука', 'штуки', 'штук')).toBe('штуки')
		expect(pluralizeRu(25, 'штука', 'штуки', 'штук')).toBe('штук')
	})
})

describe('formatCountNoun', () => {
	it('formats RU count + noun', () => {
		expect(formatCountNoun(1, 'штука', 'штуки', 'штук', 'ru')).toBe('1 штука')
		expect(formatCountNoun(3, 'штука', 'штуки', 'штук', 'ru')).toBe('3 штуки')
		expect(formatCountNoun(5, 'штука', 'штуки', 'штук', 'ru')).toBe('5 штук')
	})

	it('uses EN pluralization for en locale', () => {
		expect(formatCountNoun(1, 'item', 'items', 'items', 'en')).toBe('1 item')
		expect(formatCountNoun(2, 'item', 'items', 'items', 'en')).toBe('2 items')
	})
})
