/* eslint-disable @typescript-eslint/no-unused-vars */
import { enUS } from './en-US';
import { zhCN } from './zh-CN';

// check whether the two types are exact the same
// show a type error if there's some property missing from one type that is required in the other type
let en2zh: typeof zhCN = enUS;
let zh2en: typeof enUS = zhCN;

// type of a root-to-leaf path in a nested object, each layer separated by dot,
// e.g. Leaves<{a: string, nest: {b: string, c: string}}> is 'a' | 'nest.b' | 'nest.c'
type Leaves<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends object
    ? Leaves<T[K], `${Prefix}${K}.`>
    : `${Prefix}${K}`;
}[keyof T & string];

// type of a valid id in `intl.formatMessage`/`FormattedMessage`
export type MessageId = Leaves<typeof enUS>;

// use this wrapper to check whether a message id is valid
export const MID = (id: MessageId): string => id;
