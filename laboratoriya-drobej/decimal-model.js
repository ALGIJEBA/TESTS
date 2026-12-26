export const places = ['Целые', 'Десятые', 'Сотые', 'Тысячные'];
const short = ['целые', 'десятые', 'сотые', 'тысячные'];

export function readDecimal(raw) {
  const text = raw.trim().replace(',', '.').replace('−', '-');
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) || text.length > 35) return null;
  const [whole, fraction = ''] = text.replace(/^[+-]/, '').split('.');
  return { value: BigInt((whole || '0') + fraction) * (text.startsWith('-') ? -1n : 1n), base: 10n ** BigInt(fraction.length) };
}

export function equalDecimal(raw, expected) {
  const a = readDecimal(raw), b = readDecimal(String(expected));
  return Boolean(a && b && a.value * b.base === b.value * a.base);
}

export function equalFraction(num, den, targetNum, targetDen) {
  if (!/^\d{1,15}$/.test(num.trim()) || !/^\d{1,15}$/.test(den.trim())) return false;
  const a = BigInt(num), b = BigInt(den);
  return b > 0n && a * BigInt(targetDen) === b * BigInt(targetNum);
}

export function shiftedDigits(decimal, shift, minWhole = 1, minFraction = 0) {
  const [whole, fraction = ''] = decimal.replace('.', ',').split(',');
  const digits = whole + fraction;
  const split = whole.length + shift;
  let head = split <= 0 ? '0' : digits.slice(0, split).padEnd(split, '0');
  let tail = split < 0 ? '0'.repeat(-split) + digits : digits.slice(split);
  head = head.replace(/^0+(?=\d)/, '').padStart(minWhole, '0');
  tail = tail.padEnd(minFraction, '0');
  return [head, tail];
}

export const showShift = (decimal, shift) => {
  const [whole, fractional] = shiftedDigits(decimal, shift);
  const tail = fractional.replace(/0+$/, '');
  return whole + (tail ? ',' + tail : '');
};

export function columnPlan(a, b, operation) {
  const operands = [a, b].map(text => text.split(','));
  const scale = Math.max(1, ...operands.map(([_, fraction]) => (fraction ?? '').length));
  const given = operands.map(([whole, fraction = '']) => [Number(whole), ...Array.from({ length: scale }, (_, i) => fraction[i] === undefined ? null : Number(fraction[i]))]);
  const columns = places.slice(0, scale + 1);
  const actions = [];
  const rows = given.map(row => [...row]);
  const result = Array(columns.length).fill(null);
  const carries = Array(columns.length).fill(0);
  const next = entry => actions.push({ ...entry, rows: rows.map(row => [...row]), result: [...result], carries: [...carries] });
  next({ kind: 'align' });
  rows.forEach((row, id) => row.forEach((digit, col) => {
    if (digit === null) { next({ kind: 'pad', row: id, col }); row[col] = 0; }
  }));
  for (let col = columns.length - 1; col >= 0; col--) {
    const [above, below] = rows;
    if (operation === '−') {
      if (above[col] < below[col]) {
        let source = col - 1;
        while (above[source] === 0) source--;
        for (let at = source; at < col; at++) {
          next({ kind: 'borrow', from: at, col: at + 1, why: `Одна доля старшего разряда превращается в десять долей следующего. В столбце «${short[at]}» останется ${above[at] - 1}, в столбце «${short[at + 1]}» станет ${above[at + 1] + 10}.` });
          above[at]--; above[at + 1] += 10;
        }
      }
      const expected = above[col] - below[col];
      next({ kind: 'compute', col, expected, expression: `${above[col]} − ${below[col]}`, why: `Записываем ${expected} в столбец «${short[col]}».` });
      result[col] = expected;
    } else {
      const expected = above[col] + below[col] + carries[col];
      next({ kind: 'compute', col, expected, expression: [above[col], below[col], carries[col] || null].filter(x => x !== null).join(' + '), why: expected >= 10 && col ? `Получилось ${expected} в столбце «${short[col]}». Следующий шаг — обмен.` : `Записываем ${expected} в столбец «${short[col]}».` });
      if (expected >= 10 && col) {
        next({ kind: 'carry', col, amount: expected, why: `Обменяли десять долей на одну в столбце «${short[col - 1]}». В столбце «${short[col]}» осталось ${expected - 10}.` });
        carries[col - 1]++;
        result[col] = expected - 10;
      } else result[col] = expected;
    }
  }
  const total = `${result[0]},${result.slice(1).join('')}`;
  next({ kind: 'total', expected: total, why: `Запятая ответа стоит под запятыми. ${a} ${operation} ${b} = ${total}.` });
  return { given, columns, actions, total };
}

export const frac = (n, d) => `<span class="fraction"><span>${n}</span><span>${d}</span></span>`;
export const notation = content => `<span class="notation">${content}</span>`;
