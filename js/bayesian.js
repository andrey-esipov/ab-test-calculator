const Bayesian = (() => {
  function posteriorBeta(conversions, visitors, priorA = 1, priorB = 1) {
    return { a: conversions + priorA, b: visitors - conversions + priorB };
  }

  function betaPdf(x, a, b) {
    return jStat.beta.pdf(x, a, b);
  }

  function probabilityVariantBeatsControl(c1, n1, c2, n2, samples = 4000) {
    const post1 = posteriorBeta(c1, n1);
    const post2 = posteriorBeta(c2, n2);
    let wins = 0;
    for (let i = 0; i < samples; i++) {
      const s1 = jStat.beta.sample(post1.a, post1.b);
      const s2 = jStat.beta.sample(post2.a, post2.b);
      if (s2 > s1) wins++;
    }
    return wins / samples;
  }

  return { posteriorBeta, betaPdf, probabilityVariantBeatsControl };
})();
