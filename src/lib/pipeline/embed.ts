import { tokenize } from "./text";

export const EMBEDDING_DIMS = 128;

function hashToken(token: string): number {
  let h = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function embedText(text: string, dims = EMBEDDING_DIMS): number[] {
  const vec = new Array<number>(dims).fill(0);
  const tokens = tokenize(text);
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const h = hashToken(token);
    vec[h % dims] += 1;
    vec[(h >>> 8) % dims] += 0.35;
    if (i > 0) {
      const bigram = `${tokens[i - 1]}_${token}`;
      vec[hashToken(bigram) % dims] += 0.6;
    }
  }
  return l2normalize(vec);
}

export function l2normalize(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vec.map((value) => value / norm);
}

export function cosine(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < n; i += 1) dot += a[i] * b[i];
  return dot;
}

export function averageEmbedding(vectors: number[][], dims = EMBEDDING_DIMS): number[] {
  if (vectors.length === 0) return new Array<number>(dims).fill(0);
  const acc = new Array<number>(dims).fill(0);
  for (const vec of vectors) {
    for (let i = 0; i < dims; i += 1) acc[i] += vec[i] ?? 0;
  }
  return l2normalize(acc.map((value) => value / vectors.length));
}
