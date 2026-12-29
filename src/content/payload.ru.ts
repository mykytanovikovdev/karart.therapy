/** Payload's own Russian strings that are wrong or unclear to a person who is not a developer. */
export const wording = {
  error: {
    followingFieldsInvalid_one: 'Не заполнено или заполнено с ошибкой:',
    followingFieldsInvalid_other: 'Не заполнено или заполнено с ошибкой:',
  },
  general: {
    aboutToDelete: 'Удалить «<1>{{title}}</1>» ({{label}})? Вернуть будет нельзя.',
    aboutToDeleteCount_many: '{{label}}: {{count}}. Удалить? Вернуть будет нельзя.',
    aboutToDeleteCount_one: '{{label}}: {{count}}. Удалить? Вернуть будет нельзя.',
    aboutToDeleteCount_other: '{{label}}: {{count}}. Удалить? Вернуть будет нельзя.',
    backToDashboard: 'Вернуться в начало',
    clear: 'Очистить',
    createNew: 'Добавить',
    createNewLabel: 'Добавить: {{label}}',
    creatingNewLabel: 'Новая запись: {{label}}',
    currentlyEditing:
      'сейчас правит эту запись. Если вы возьмёте её на себя, несохранённые изменения этого человека могут пропасть.',
    dashboard: 'Начало',
    deletedCountSuccessfully: 'Удалено. {{label}}: {{count}}.',
    deletedSuccessfully: 'Удалено.',
    duplicate: 'Сделать копию',
    false: 'Нет',
    noResultsDescription: 'Если вы что-то искали, очистите поиск.',
    noResultsFound: 'Здесь пока пусто',
    none: 'Ничего',
    searchBy: 'Искать по полю «{{label}}»',
    selectedCount: 'Выбрано: {{count}} {{label}}',
    successfullyCreated: 'Сохранено: {{label}}.',
    successfullyDuplicated: 'Копия готова: {{label}}.',
    titleDeleted: 'Удалено: {{label}} «{{title}}».',
    true: 'Да',
    updatedSuccessfully: 'Сохранено.',
  },
  fields: {
    chooseFromExisting: 'Выбрать из загруженных',
  },
  version: {
    aboutToRestore: 'Вернуть запись ({{label}}) к тому, что было {{versionDate}}?',
    aboutToRestoreGlobal: 'Вернуть «{{label}}» к тому, что было {{versionDate}}?',
    aboutToRevertToPublished: 'Черновик пропадёт, останется то, что сейчас на сайте. Продолжить?',
    aboutToUnpublish:
      'Всё целиком пропадёт с сайта, а здесь останется черновиком. Чтобы изменить текст, убирать не нужно: поправьте его и нажмите «Опубликовать на сайте». Убрать?',
    changed: 'Есть изменения, которых ещё нет на сайте',
    confirmRevertToSaved: 'Вернуть то, что сейчас на сайте?',
    confirmUnpublish: 'Убрать с сайта',
    currentDraft: 'Черновик сейчас',
    draftSavedSuccessfully: 'Черновик сохранён. На сайте его пока не видно.',
    publish: 'Опубликовать',
    publishChanges: 'Опубликовать на сайте',
    revertToPublished: 'Вернуть то, что сейчас на сайте',
    unpublish: 'Убрать с сайта',
    unpublishedSuccessfully: 'Убрано с сайта.',
    unpublishing: 'Убираем с сайта…',
    versions: 'Прошлые версии',
  },
}

/** The same for the tab about search engines, which is a plugin. */
export const seoWording = {
  autoGenerate: 'Заполнить из страницы',
  bestPractices: 'советы Google (по-английски)',
  charactersLeftOver: 'ещё можно {{characters}}',
  charactersToGo: 'не хватает {{characters}}',
  charactersTooMany: 'лишних {{characters}}',
  checksPassing: 'готово {{current}} из {{max}}',
  lengthTipDescription:
    'Можно не заполнять: возьмём вступление страницы. Если пишете своё, лучше от {{minLength}} до {{maxLength}} символов: ',
  lengthTipTitle:
    'Можно не заполнять: возьмём заголовок страницы и имя. Если пишете свой, лучше от {{minLength}} до {{maxLength}} символов: ',
  missing: 'Пусто',
  preview: 'Как это выглядит в поиске',
  previewDescription: 'Google может показать и другой текст с этой страницы.',
}

/** The same for the editor of texts. It puts its own strings over those of the config. */
export const editorWording = {
  align: {
    alignCenterLabel: 'По центру',
    alignLeftLabel: 'Слева',
    alignRightLabel: 'Справа',
  },
  blockquote: { label: 'Крупная фраза' },
  heading: { label: 'Заголовок {{headingLevel}}' },
  orderedList: { label: 'Список с номерами' },
  paragraph: { label: 'Обычный абзац', label2: 'Обычный абзац' },
  textState: { defaultStyle: 'Обычный текст' },
  unorderedList: { label: 'Список' },
}
