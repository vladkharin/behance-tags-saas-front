import {
  analyticsInternal,
  TAG_GENERATOR_PATH,
  type GeneratorMode,
} from "./acquisition";
import { googleAction } from "./googleAnalytics";
import { observe } from "./anonymousCounts";

const steps = {
  started: ["Начат ввод", "Started typing"],
  submit: ["Запущен подбор", "Submitted"],
  empty: ["Пустое поле", "Empty input"],
  link: ["Только ссылка", "Link only"],
  unmatched: ["Нет совпадений", "No matches"],
  failed: ["Ошибка подбора", "Matching failed"],
  result: ["Получены теги", "Tags generated"],
  quick: ["Выбран тип работы", "Work type chosen"],
  blank: ["Открыт пустой список", "Blank list opened"],
  copy_request: ["Нажато копирование", "Copy requested"],
  copy_failed: ["Автокопирование недоступно", "Clipboard unavailable"],
} as const;
const labels = {
  ...steps,
  edit: ["Правка набора", "Edited selection"],
  copy: ["Скопировано", "Copied"],
  csv: ["Запрошен CSV", "CSV requested"],
};
const modes = {
  description: ["свой проект", "own project"],
  manual: ["вручную", "manual"],
  example: ["пример", "example"],
};

// Only fixed codes. No description, tag, referrer, form state or free-form event.
export function recordPickerStep(
  step: keyof typeof steps,
  mode: GeneratorMode,
) {
  if (!Object.hasOwn(steps, step) || !Object.hasOwn(modes, mode)) return;
  void observe(
    TAG_GENERATOR_PATH,
    analyticsInternal(),
    `tag-generator/${step}/${mode}`,
    () => {
      if (["submit", "result", "copy_request", "copy_failed"].includes(step))
        googleAction(TAG_GENERATOR_PATH, "tag_generator_" + step, mode);
    },
  );
}

export function pickerLabel(metric: string, en: boolean) {
  const [tool, action, mode, ...extra] = metric.split("/");
  if (
    tool !== "tag-generator" ||
    extra.length ||
    !Object.hasOwn(labels, action) ||
    !Object.hasOwn(modes, mode)
  )
    return metric;
  const i = en ? 1 : 0;
  return (
    labels[action as keyof typeof labels][i] +
    " · " +
    modes[mode as GeneratorMode][i]
  );
}
