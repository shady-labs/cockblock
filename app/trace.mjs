export function traceSvg(points, index, showStates = true) {
  let start = 0;
  let line = '';
  let area = '';
  let markers = '';
  for (let i = 0; i < points.length; i++) {
    const y = points[i];
    if (y == null) continue;
    const x = i * 10 + 5;
    if (points[i - 1] == null) start = x - 5;
    const previous = points[i - 1];
    const segment = previous == null ? 'M' + (x - 5) + ' ' + y + 'H' + x :
      previous === y ? 'h10' : 'C' + (x - 5) + ' ' + previous + ' ' + (x - 5) + ' ' + y + ' ' + x + ' ' + y;
    line += segment;
    area += segment;
    if (points[i + 1] == null) {
      line += 'h5';
      area += 'h5V54H' + start + 'Z';
    }
    if (showStates && (y > 10 || i === points.length - 1)) {
      const tone = y === 10 ? 'up' : y === 44 ? 'down' : 'partial';
      markers += '<path class="' + tone + '" d="M' + x + ' ' + y + 'h0"/>';
    }
  }
  const id = 'fade-' + index;
  return '<svg aria-hidden="true" viewBox="0 0 ' + points.length * 10 + ' 54" preserveAspectRatio="none">' +
    '<defs><linearGradient id="' + id + '" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".18"/>' +
    '<stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
    '<path fill="url(#' + id + ')" d="' + area + '"/><path class="trace" d="' + line + '"/>' +
    '<g class="markers">' + markers + '</g></svg>';
}
