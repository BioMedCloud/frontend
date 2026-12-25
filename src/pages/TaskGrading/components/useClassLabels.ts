import type { MessageId } from '@/locales/check';
import { useIntl } from '@umijs/max';
import { useMemo } from 'react';

// class names of the diabetic retinopathy model, see DR_CLASS_NAMES in the algorithm
const KNOWN_CLASSES: Record<string, MessageId> = {
  '0_No_DR': 'pages.grading.class.noDr',
  '1_Mild_NPDR': 'pages.grading.class.mild',
  '2_Moderate_NPDR': 'pages.grading.class.moderate',
  '3_Severe_NPDR': 'pages.grading.class.severe',
  '4_PDR': 'pages.grading.class.proliferative',
};

/** Names of the classes for people. Unknown classes keep the name from the file. */
export const useClassLabels = (classNames: string[]): string[] => {
  const intl = useIntl();
  return useMemo(
    () =>
      classNames.map((name) => {
        const id = KNOWN_CLASSES[name];
        return id ? `${name[0]} ${intl.formatMessage({ id })}` : name;
      }),
    [classNames, intl],
  );
};
