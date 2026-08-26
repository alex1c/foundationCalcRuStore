import type { TranslationTree } from '../types'

/** Russian catalog — primary RuStore locale. */
export const ru: TranslationTree = {
	app: {
		title: 'Калькулятор фундамента',
		subtitle: 'ForestMusic',
	},
	calculator: {
		phaseBadge:
			'Фаза 1: расчётный движок. Полный UI входа — в следующих фазах.',
		intro:
			'Оценка бетона, арматуры и опалубки. Не заменяет проект конструкции.',
		calculate: 'Рассчитать',
		typeLabel: 'Тип фундамента',
		typeStrip: 'Ленточный',
		typeSlab: 'Плитный',
		typeColumn: 'Столбчатый',
		visualizationPlaceholder:
			'Схема фундамента появится в следующей фазе UI.',
		sections: {
			inputs: 'Входные данные',
			reinforcement: 'Арматура (параметры по умолчанию)',
		},
		fields: {
			totalLengthM: 'Длина ленты, м',
			stripWidthM: 'Ширина ленты, м',
			stripHeightM: 'Высота ленты, м',
			slabLengthM: 'Длина плиты, м',
			slabWidthM: 'Ширина плиты, м',
			slabThicknessM: 'Толщина плиты, м',
			columnWidthM: 'Ширина столба, м',
			columnLengthM: 'Длина столба, м',
			columnHeightM: 'Высота столба, м',
			columnQuantity: 'Количество столбов',
			reservePercent: 'Запас бетона, %',
		},
		result: {
			heroHeading: 'Бетон с запасом',
			heroUnit: 'м³',
			baseConcrete: 'Базовый объём: {value} м³',
			reserveLine: 'Запас {percent}%: {value} м³',
			formworkLine: 'Опалубка (оценка): {value} м²',
			rebarMassLine: 'Арматура: ≈{value} кг',
			rebarLengthLine: 'Длина арматуры: {value} м',
		},
		explanation: {
			toggleLabel: 'Как посчитали',
			toggleHintCollapsed: 'Показать пояснение',
			toggleHintExpanded: 'Скрыть пояснение',
			phaseNote:
				'Оценка материалов по геометрии. Не проверяет несущую способность и не проектирует армирование.',
		},
		share: {
			button: 'Поделиться',
			sheetTitle: 'Поделиться результатом',
			textAction: 'Текст',
			textActionHint: 'Краткий результат для мессенджера',
			pdfAction: 'PDF',
			pdfActionHint: 'Отчёт для печати или файла',
			cancel: 'Отмена',
			reportTitle: 'Расчёт фундамента',
			footer: 'Рассчитано в приложении «Калькулятор фундамента».',
			sections: {
				inputs: 'Входные данные',
				result: 'Результат',
				explanation: 'Пояснение',
			},
			status: {
				generatingPdf: 'Готовим PDF…',
			},
			errors: {
				generic: 'Не удалось поделиться. Попробуйте ещё раз.',
				unavailable: 'Обмен недоступен на этом устройстве.',
				pdfFailed: 'Не удалось создать PDF.',
			},
		},
		errors: {
			field: {
				empty: 'Заполните поле',
				invalidFormat: 'Введите число, например 4 или 4,5',
				notPositive: 'Число должно быть больше нуля',
				negative: 'Отрицательные значения не поддерживаются',
				tooLarge: 'Слишком большое значение',
				notFinite: 'Некорректное число',
			},
			domain: {
				invalidDimension: 'Проверьте размеры',
				invalidQuantity: 'Проверьте количество столбов',
				invalidReserve: 'Запас должен быть от 0 до 100%',
				invalidReinforcement: 'Проверьте параметры арматуры',
				impossibleCover: 'Защитный слой не помещается в сечение',
				stripWidthExceedsOuter: 'Ширина ленты слишком велика для контура',
				notFinite: 'Некорректный расчёт',
				generic: 'Не удалось рассчитать',
			},
		},
	},
}
