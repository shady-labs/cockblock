for (const chart of document.querySelectorAll('.history')) {
  const targets = chart.querySelectorAll('i');
  const tooltip = chart.querySelector('span');
  const last = targets.length - 1;
  let current = last;

  chart.tabIndex = 0;
  chart.setAttribute('role', 'slider');
  chart.setAttribute('aria-valuemin', '1');
  chart.setAttribute('aria-valuemax', targets.length);
  chart.setAttribute('aria-valuenow', targets.length);
  chart.setAttribute('aria-valuetext', targets[last].dataset.info);

  function show(index) {
    targets[current].classList.remove('selected');
    current = Math.max(0, Math.min(index, last));
    const target = targets[current];
    target.classList.add('selected');
    chart.setAttribute('aria-valuenow', current + 1);
    chart.setAttribute('aria-valuetext', target.dataset.info);
    tooltip.textContent = target.dataset.info;
    tooltip.hidden = false;
    const left = target.offsetLeft + (target.offsetWidth - tooltip.offsetWidth) / 2;
    tooltip.style.left = Math.max(0, Math.min(left, chart.clientWidth - tooltip.offsetWidth)) + 'px';
  }

  function hide() {
    targets[current].classList.remove('selected');
    tooltip.hidden = true;
  }

  function inspect(event) {
    const bounds = chart.getBoundingClientRect();
    show(Math.floor((event.clientX - bounds.left) * targets.length / bounds.width));
  }

  chart.addEventListener('pointermove', inspect);
  chart.addEventListener('pointerdown', inspect);
  chart.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') hide();
  });
  chart.addEventListener('focus', () => show(current));
  chart.addEventListener('blur', hide);
  chart.addEventListener('keydown', event => {
    if (event.key === 'Escape') return hide();
    const positions = {
      ArrowLeft: current - 1, ArrowDown: current - 1,
      ArrowRight: current + 1, ArrowUp: current + 1,
      Home: 0, End: last
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    show(positions[event.key]);
  });
}
