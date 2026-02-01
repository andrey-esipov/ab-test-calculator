const state = {
  bayesian: false,
};

const elements = {
  controlVisitors: document.getElementById('controlVisitors'),
  controlConversions: document.getElementById('controlConversions'),
  variantVisitors: document.getElementById('variantVisitors'),
  variantConversions: document.getElementById('variantConversions'),
  baseline: document.getElementById('baseline'),
  mde: document.getElementById('mde'),
  alpha: document.getElementById('alpha'),
  power: document.getElementById('power'),
  abResults: document.getElementById('abResults'),
  sampleResults: document.getElementById('sampleResults'),
  bayesianToggle: document.getElementById('bayesianToggle'),
  themeToggle: document.getElementById('themeToggle'),
  copySummary: document.getElementById('copySummary'),
  powerSlider: document.getElementById('powerSlider'),
  powerSliderLabel: document.getElementById('powerSliderLabel'),
};

const charts = {
  dist: Charts.distributionChart('#distChart'),
  ci: Charts.confidenceChart('#ciChart'),
  power: Charts.powerChart('#powerChart'),
  bayes: Charts.bayesChart('#bayesChart'),
};

function formatPct(x) {
  return (x * 100).toFixed(2) + '%';
}

function update() {
  const n1 = +elements.controlVisitors.value;
  const c1 = +elements.controlConversions.value;
  const n2 = +elements.variantVisitors.value;
  const c2 = +elements.variantConversions.value;

  const { p1, p2, pValue } = Stats.twoProportionZTest(c1, n1, c2, n2);
  const lift = (p2 - p1) / p1;
  const ci = Stats.confidenceInterval(c1, n1, c2, n2, +elements.alpha.value || 0.05);
  const sig = pValue < +elements.alpha.value;

  let bayesText = '';
  if (state.bayesian) {
    const prob = Bayesian.probabilityVariantBeatsControl(c1, n1, c2, n2);
    bayesText = `<div><strong>Bayesian P(variant > control):</strong> ${(prob * 100).toFixed(1)}%</div>`;
  }

  elements.abResults.innerHTML = `
    <div><strong>Control rate:</strong> ${formatPct(p1)} <span class="info" data-tip="Conversions / visitors for control.">ⓘ</span></div>
    <div><strong>Variant rate:</strong> ${formatPct(p2)} <span class="info" data-tip="Conversions / visitors for variant.">ⓘ</span></div>
    <div><strong>Relative lift:</strong> ${(lift * 100).toFixed(2)}%</div>
    <div><strong>P-value:</strong> ${pValue.toFixed(4)}</div>
    <div><strong>95% CI (diff):</strong> [${(ci.low * 100).toFixed(2)}%, ${(ci.high * 100).toFixed(2)}%]</div>
    <div><strong>Significance:</strong> ${sig ? 'Yes ✅' : 'No'}</div>
    ${bayesText}
  `;

  const baseline = +elements.baseline.value / 100;
  const mde = +elements.mde.value / 100;
  const alpha = +elements.alpha.value;
  const power = +elements.power.value;
  const needed = Stats.sampleSize(baseline, mde, alpha, power);
  elements.sampleResults.innerHTML = `<div><strong>Required sample size per variant:</strong> ${needed.toLocaleString()}</div>`;

  const se1 = Math.sqrt(p1 * (1 - p1) / n1);
  const se2 = Math.sqrt(p2 * (1 - p2) / n2);
  charts.dist.update(p1, p2, se1, se2);
  charts.ci.update(ci);

  const nRange = d3.range(1000, 50001, 1000).map(n => ({ n, power: Stats.powerForN(baseline, mde, alpha, n) }));
  const currentN = +elements.powerSlider.value;
  charts.power.update(nRange, currentN);

  if (state.bayesian) {
    const post1 = Bayesian.posteriorBeta(c1, n1);
    const post2 = Bayesian.posteriorBeta(c2, n2);
    charts.bayes.update(post1, post2);
  }
}

function initTooltips() {
  const tooltip = document.createElement('div');
  tooltip.className = 'tooltip';
  document.body.appendChild(tooltip);
  document.body.addEventListener('mousemove', (e) => {
    const target = e.target.closest('.info');
    if (!target) {
      tooltip.style.opacity = 0;
      return;
    }
    tooltip.textContent = target.dataset.tip || '';
    tooltip.style.opacity = 1;
    tooltip.style.left = e.pageX + 12 + 'px';
    tooltip.style.top = e.pageY + 12 + 'px';
  });
}

function bindEvents() {
  document.querySelectorAll('input').forEach(inp => inp.addEventListener('input', update));
  elements.bayesianToggle.addEventListener('change', (e) => {
    state.bayesian = e.target.checked;
    document.getElementById('bayesChart').style.display = state.bayesian ? 'block' : 'none';
    update();
  });
  elements.themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light');
  });
  elements.copySummary.addEventListener('click', () => {
    const txt = elements.abResults.innerText + '\n' + elements.sampleResults.innerText;
    navigator.clipboard.writeText(txt);
  });
  elements.powerSlider.addEventListener('input', () => {
    elements.powerSliderLabel.textContent = (+elements.powerSlider.value).toLocaleString();
    update();
  });
  document.querySelectorAll('.preset').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.preset === 'low') {
        elements.baseline.value = 2;
        elements.mde.value = 5;
      } else if (btn.dataset.preset === 'med') {
        elements.baseline.value = 8;
        elements.mde.value = 10;
      } else {
        elements.baseline.value = 15;
        elements.mde.value = 20;
      }
      update();
    });
  });
}

initTooltips();
bindEvents();
document.getElementById('bayesChart').style.display = state.bayesian ? 'block' : 'none';
update();
