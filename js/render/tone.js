/** 사진에서 분위기를 정하는 색 하나를 골라, 전단지의 바탕과 글자색을 만든다. */
export function hueOf(pixels) {
  const bins = Array(24).fill(0);
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]], max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    if (d < 24) continue;                                  // 회색은 색으로 치지 않는다
    const h = (max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360;
    bins[Math.floor(h / 15) % 24] += d * (d / max);        // 진한 색일수록 크게 센다
  }
  const top = Math.max(...bins);
  return top ? bins.indexOf(top) * 15 + 7 : null;
}
/** 색이 없는 사진이나 사진이 없는 전단지는 짙은 초록 */
export function toneFrom(hue) {
  const h = hue ?? 158;
  return { deep: `hsl(${h} 32% 13%)`, clear: `hsl(${h} 32% 13% / 0)`, veil: `hsl(${h} 32% 13% / .62)`, paper: `hsl(${h} 24% 95%)`, ink: `hsl(${h} 30% 13%)`, soft: `hsl(${h} 10% 38%)`, line: `hsl(${h} 14% 80%)`, accent: `hsl(${h} 52% 34%)`, light: `hsl(${h} 58% 84%)`, dim: `hsl(${h} 14% 72%)` };
}
