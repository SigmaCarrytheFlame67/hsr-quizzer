"use strict";

// Use the same whole percentage for the title and the score shown to the player.
function quizResult(correct, total) {
  const percent = Math.round(100 * correct / total);
  const title = percent <= 33 ? "casual larper" :
                percent <= 67 ? "casual tryhard" : "omega sweat";
  return { percent, title };
}
