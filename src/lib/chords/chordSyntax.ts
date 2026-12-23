/**
 * The source of a regular expression for the part of a chord symbol after its
 * root: "m7b5", "sus4", "add9", "6/9". The line parser and the transposer use
 * the same one, so the parser never finds a chord that does not transpose.
 * "+", "°" and "-7" are whole suffixes only, so "C++" and "A-" stay text.
 */
export const CHORD_SUFFIX =
  '(?:\\+|°|-7|(?:maj|min|m|M7|dim|aug|sus\\d?|add(?:11|13|2|4|9)|[#b](?:11|13|5|9)|6\\/9|11|13|\\(add9\\)|7\\(b9\\)|[2456789])*)';
