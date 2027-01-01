/** 配列やタプルの要素が取りうる型。 */
export type ElementOf<T extends readonly unknown[]> = T[number];
