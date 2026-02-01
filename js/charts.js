const Charts = (() => {
  const colors = { control: '#3b82f6', variant: '#22c55e' };

  function setupSvg(selector) {
    const container = d3.select(selector);
    const svg = container.select('svg');
    const width = container.node().clientWidth;
    const height = 220;
    svg.attr('viewBox', `0 0 ${width} ${height}`);
    return { svg, width, height };
  }

  function distributionChart(selector) {
    const { svg, width, height } = setupSvg(selector);
    const g = svg.append('g').attr('transform', 'translate(30,10)');
    const w = width - 60;
    const h = height - 20;
    const x = d3.scaleLinear().range([0, w]);
    const y = d3.scaleLinear().range([h, 0]);

    g.append('path').attr('class', 'control');
    g.append('path').attr('class', 'variant');
    g.append('path').attr('class', 'overlap').attr('fill', '#94a3b8').attr('opacity', 0.25);

    function update(p1, p2, se1, se2) {
      const min = Math.max(0, Math.min(p1, p2) - 4 * Math.max(se1, se2));
      const max = Math.min(1, Math.max(p1, p2) + 4 * Math.max(se1, se2));
      x.domain([min, max]);
      const xs = d3.range(min, max, (max - min) / 80);
      const dist1 = xs.map(xv => ({ x: xv, y: jStat.normal.pdf(xv, p1, se1) }));
      const dist2 = xs.map(xv => ({ x: xv, y: jStat.normal.pdf(xv, p2, se2) }));
      const maxY = Math.max(d3.max(dist1, d => d.y), d3.max(dist2, d => d.y));
      y.domain([0, maxY]);

      const line = d3.line().x(d => x(d.x)).y(d => y(d.y)).curve(d3.curveBasis);
      g.select('path.control')
        .datum(dist1)
        .attr('fill', 'none')
        .attr('stroke', colors.control)
        .attr('stroke-width', 2)
        .transition().duration(700)
        .attr('d', line);
      g.select('path.variant')
        .datum(dist2)
        .attr('fill', 'none')
        .attr('stroke', colors.variant)
        .attr('stroke-width', 2)
        .transition().duration(700)
        .attr('d', line);

      const overlap = xs.map(xv => ({ x: xv, y: Math.min(jStat.normal.pdf(xv, p1, se1), jStat.normal.pdf(xv, p2, se2)) }));
      const area = d3.area().x(d => x(d.x)).y0(h).y1(d => y(d.y)).curve(d3.curveBasis);
      g.select('path.overlap')
        .datum(overlap)
        .transition().duration(700)
        .attr('d', area);
    }

    return { update };
  }

  function confidenceChart(selector) {
    const { svg, width, height } = setupSvg(selector);
    const g = svg.append('g').attr('transform', 'translate(30,60)');
    const w = width - 60;
    const x = d3.scaleLinear().range([0, w]).domain([-0.1, 0.1]);
    g.append('line').attr('class', 'axis').attr('x1', 0).attr('x2', w).attr('y1', 0).attr('y2', 0).attr('stroke', '#94a3b8');

    const ciGroup = g.append('g').attr('class', 'ci');
    const point = ciGroup.append('circle').attr('r', 7).attr('fill', colors.variant);
    const bar = ciGroup.append('line').attr('stroke', colors.variant).attr('stroke-width', 4).attr('stroke-linecap', 'round');

    const drag = d3.drag().on('drag', (event) => {
      const dx = x.invert(event.x);
      ciGroup.attr('data-drag', dx);
      render(dx, current.low, current.high);
    });
    ciGroup.call(drag);

    let current = { diff: 0, low: -0.02, high: 0.02 };

    function render(diff, low, high) {
      point.attr('cx', x(diff)).attr('cy', 0);
      bar.attr('x1', x(low)).attr('x2', x(high)).attr('y1', 0).attr('y2', 0);
    }

    function update(ci) {
      current = ci;
      const max = Math.max(Math.abs(ci.low), Math.abs(ci.high), 0.02);
      x.domain([-max * 1.2, max * 1.2]);
      g.select('line.axis').attr('x2', w);
      ciGroup.transition().duration(700).on('end', () => render(ci.diff, ci.low, ci.high));
      render(ci.diff, ci.low, ci.high);
    }

    return { update };
  }

  function powerChart(selector) {
    const { svg, width, height } = setupSvg(selector);
    const g = svg.append('g').attr('transform', 'translate(40,10)');
    const w = width - 60;
    const h = height - 30;
    const x = d3.scaleLinear().range([0, w]);
    const y = d3.scaleLinear().range([h, 0]).domain([0, 1]);

    g.append('g').attr('class', 'x-axis').attr('transform', `translate(0,${h})`);
    g.append('g').attr('class', 'y-axis');
    const linePath = g.append('path').attr('fill', 'none').attr('stroke', colors.control).attr('stroke-width', 2);
    const marker = g.append('circle').attr('r', 5).attr('fill', colors.variant);

    function update(data, currentN) {
      x.domain(d3.extent(data, d => d.n));
      g.select('.x-axis').call(d3.axisBottom(x).ticks(4));
      g.select('.y-axis').call(d3.axisLeft(y).ticks(4));

      const line = d3.line().x(d => x(d.n)).y(d => y(d.power)).curve(d3.curveBasis);
      linePath.datum(data).transition().duration(700).attr('d', line);

      const closest = data.reduce((a, b) => Math.abs(b.n - currentN) < Math.abs(a.n - currentN) ? b : a);
      marker.transition().duration(500).attr('cx', x(closest.n)).attr('cy', y(closest.power));
    }

    return { update };
  }

  function bayesChart(selector) {
    const { svg, width, height } = setupSvg(selector);
    const g = svg.append('g').attr('transform', 'translate(30,10)');
    const w = width - 60;
    const h = height - 20;
    const x = d3.scaleLinear().range([0, w]).domain([0, 1]);
    const y = d3.scaleLinear().range([h, 0]);

    g.append('path').attr('class', 'control');
    g.append('path').attr('class', 'variant');

    function update(post1, post2) {
      const xs = d3.range(0.001, 0.999, 0.01);
      const d1 = xs.map(xv => ({ x: xv, y: Bayesian.betaPdf(xv, post1.a, post1.b) }));
      const d2 = xs.map(xv => ({ x: xv, y: Bayesian.betaPdf(xv, post2.a, post2.b) }));
      const maxY = Math.max(d3.max(d1, d => d.y), d3.max(d2, d => d.y));
      y.domain([0, maxY]);
      const line = d3.line().x(d => x(d.x)).y(d => y(d.y)).curve(d3.curveBasis);
      g.select('path.control')
        .datum(d1)
        .attr('fill', 'none')
        .attr('stroke', colors.control)
        .attr('stroke-width', 2)
        .transition().duration(700)
        .attr('d', line);
      g.select('path.variant')
        .datum(d2)
        .attr('fill', 'none')
        .attr('stroke', colors.variant)
        .attr('stroke-width', 2)
        .transition().duration(700)
        .attr('d', line);
    }

    return { update };
  }

  return { distributionChart, confidenceChart, powerChart, bayesChart };
})();
