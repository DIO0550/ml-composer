import type { ElementOf } from "@/types/ElementOf";

/** 空のタプルの項目を除き、配列の項目を候補の要素型に置き換えた選択結果。 */
export type SelectionOf<T extends object> = {
  readonly [K in keyof T as T[K] extends readonly []
    ? never
    : K]: T[K] extends readonly unknown[] ? ElementOf<T[K]> : T[K];
};
