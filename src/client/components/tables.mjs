import { escape } from './elements.mjs';

function table(titleText, columns, rows, action = '') {
  const body = rows.map(cells => '<tr role="row">' + cells.map((cell, index) =>
    '<td role="cell"' + (columns[index] === 'Actions' ? ' class="action-col"' : '') +
    '><span class="cell-label" aria-hidden="true">' + escape(columns[index]) + '</span><div class="cell-value">' + cell + '</div></td>'
  ).join('') + '</tr>').join('');
  return '<section class="card"><div class="table-header"><h2 class="card-title">' + escape(titleText) + '</h2>' +
    action + '</div><div class="table-wrap"><table class="data-table" role="table" aria-label="' + escape(titleText) + '"><thead role="rowgroup"><tr role="row">' +
    columns.map(column => '<th role="columnheader" scope="col"' + (column === 'Actions' ? ' class="action-col"' : '') +
      '>' + escape(column) + '</th>').join('') +
    '</tr></thead><tbody role="rowgroup">' + body + '</tbody></table></div></section>';
}


export { table };
