import { exactInteger } from "./json-boundary";

/** Nested command envelope: preserve exact numeric lexemes and reject duplicates
 * before ordinary JS numeric decoding. Strings, including decimal centime
 * strings, are decoded independently and never converted to Number here. */
export function parseExactCommandJson(text: string, maxBytes = 400000): unknown {
  if (text.length > maxBytes || new TextEncoder().encode(text).length > maxBytes) throw Error("invalid-json");
  let position = 0, nodes = 0;
  const invalid = (): never => { throw Error("invalid-json"); };
  const whitespace = () => { while (/[ \t\r\n]/.test(text[position] ?? "")) position++; };
  const string = (): string => {
    if (text[position++] !== '"') return invalid(); const start = position - 1;
    while (position < text.length) {
      const c = text[position++]; if (c === "\\") { position++; continue; }
      if (c === '"') { try { return JSON.parse(text.slice(start, position)) as string; } catch { return invalid(); } }
    }
    return invalid();
  };
  const value = (depth: number): unknown => {
    if (++nodes > 10000 || depth > 12) return invalid(); whitespace();
    const c = text[position];
    if (c === '"') return string();
    if (c === "{") {
      position++; whitespace(); const result: Record<string, unknown> = Object.create(null), seen = new Set<string>();
      if (text[position] !== "}") for (;;) {
        const key = string(); if (seen.has(key)) return invalid(); seen.add(key); whitespace();
        if (text[position++] !== ":") return invalid(); result[key] = value(depth + 1); whitespace();
        if (text[position] === "}") break; if (text[position++] !== ",") return invalid(); whitespace();
      }
      if (text[position++] !== "}") return invalid(); return result;
    }
    if (c === "[") {
      position++; whitespace(); const result: unknown[] = [];
      if (text[position] !== "]") for (;;) {
        result.push(value(depth + 1)); whitespace(); if (text[position] === "]") break;
        if (text[position++] !== ",") return invalid(); whitespace();
      }
      if (text[position++] !== "]") return invalid(); return result;
    }
    for (const [token, literal] of [["true", true], ["false", false], ["null", null]] as const) {
      if (text.startsWith(token, position)) { position += token.length; return literal; }
    }
    const token = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/.exec(text.slice(position))?.[0];
    if (!token || token.length > 32768) return invalid(); position += token.length;
    try { return exactInteger(token); } catch { return invalid(); }
  };
  const result = value(0); whitespace(); if (position !== text.length) return invalid(); return result;
}
