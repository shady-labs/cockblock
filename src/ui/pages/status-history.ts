for (const chart of document.querySelectorAll<HTMLElement>('.history')) {
  const targets = chart.querySelectorAll<HTMLElement>('i');
  const tooltip = chart.querySelector<HTMLSpanElement>('span');
  if (!tooltip || !targets.length) continue;
  const label = tooltip;
  const last = targets.length - 1;
  let current = last;

  chart.tabIndex = 0;
  chart.setAttribute('role', 'slider');
  chart.setAttribute('aria-valuemin', '1');
  chart.setAttribute('aria-valuemax', String(targets.length));
  chart.setAttribute('aria-valuenow', String(targets.length));
  chart.setAttribute('aria-valuetext', targets[last].dataset.info ?? '');

  function show(index: number) {
    targets[current].classList.remove('selected');
    current = Math.max(0, Math.min(index, last));
    const target = targets[current];
    target.classList.add('selected');
    chart.setAttribute('aria-valuenow', String(current + 1));
    chart.setAttribute('aria-valuetext', target.dataset.info ?? '');
    label.textContent = target.dataset.info ?? '';
    label.hidden = false;
    const left = target.offsetLeft + (target.offsetWidth - label.offsetWidth) / 2;
    label.style.left = Math.max(0, Math.min(left, chart.clientWidth - label.offsetWidth)) + 'px';
  }

  function hide() {
    targets[current].classList.remove('selected');
    label.hidden = true;
  }

  function inspect(event: PointerEvent) {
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
    const positions: Record<string, number> = {
      ArrowLeft: current - 1, ArrowDown: current - 1,
      ArrowRight: current + 1, ArrowUp: current + 1,
      Home: 0, End: last
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    show(positions[event.key]);
  });
}
