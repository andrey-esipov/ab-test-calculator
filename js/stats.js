const Stats = (() => {
  const zFromAlpha = (alpha) => Math.abs(jStat.normal.inv(alpha / 2, 0, 1));

  function twoProportionZTest(c1, n1, c2, n2) {
    const p1 = c1 / n1;
    const p2 = c2 / n2;
    const p = (c1 + c2) / (n1 + n2);
    const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
    const z = (p2 - p1) / se;
    const pValue = 2 * (1 - jStat.normal.cdf(Math.abs(z), 0, 1));
    return { p1, p2, z, pValue };
  }

  function confidenceInterval(c1, n1, c2, n2, alpha = 0.05) {
    const p1 = c1 / n1;
    const p2 = c2 / n2;
    const diff = p2 - p1;
    const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
    const z = zFromAlpha(alpha);
    return { diff, low: diff - z * se, high: diff + z * se, se };
  }

  function sampleSize(baseline, mde, alpha, power) {
    const p1 = baseline;
    const p2 = baseline * (1 + mde);
    const pBar = (p1 + p2) / 2;
    const zAlpha = zFromAlpha(alpha);
    const zBeta = Math.abs(jStat.normal.inv(1 - power, 0, 1));
    const delta = Math.abs(p2 - p1);
    const n = 2 * Math.pow(zAlpha + zBeta, 2) * pBar * (1 - pBar) / Math.pow(delta, 2);
    return Math.ceil(n);
  }

  function powerForN(baseline, mde, alpha, n) {
    const p1 = baseline;
    const p2 = baseline * (1 + mde);
    const delta = Math.abs(p2 - p1);
    const pBar = (p1 + p2) / 2;
    const se = Math.sqrt(2 * pBar * (1 - pBar) / n);
    const zAlpha = zFromAlpha(alpha);
    const z = delta / se - zAlpha;
    return jStat.normal.cdf(z, 0, 1);
  }

  return { twoProportionZTest, confidenceInterval, sampleSize, powerForN };
})();
