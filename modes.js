"use strict";

const quickSize = 10;

// Shuffle only the prefix we need, preserving the full quiz order.
function quizDeck(bank, mode, random = Math.random) {
  if (mode === "full") return bank;
  const pool = bank.slice();
  const size = Math.min(quickSize, pool.length);
  for (let i = 0; i < size; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, size);
}
