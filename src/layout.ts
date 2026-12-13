// Capacity of one score label, using the widest digit in the bundled DM Sans Bold
// (0.704 em, rounded up). Leave room for the name, labels, track and card insets.
export function scoreMetrics(cardWidth: number, cardHeight: number, score: number) {
  const width = cardWidth * 0.9 - 5;
  const height = cardHeight * 0.818 - 102;
  const fontSize = Math.floor(Math.min(
    cardHeight * 0.345,
    height / 1.03,
    width / (0.71 * String(score).length),
  ));
  return { fontSize, lineHeight: Math.ceil(fontSize * 1.03), letterSpacing: -fontSize * 0.03 };
}
