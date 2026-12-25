const functions = {
  sqrt: Math.sqrt, cbrt: Math.cbrt,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, arctg: Math.atan,
  sin: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan
};

function tokensFor(source) {
  if (!source.trim() || source.length > 180) throw new Error('Введи короткое математическое выражение.');
  const clean = source.toLowerCase().replaceAll(',', '.').replace(/[⁄÷∶:]/g, '/').replace(/[·×⋅]/g, '*').replace(/[−–]/g, '-')
    .replace(/[а]/g, 'a').replace(/[вб]/g, 'b').replaceAll('²', '^2').replaceAll('³', '^3');
  const found = clean.match(/\d+(?:\.\d+)?|\.[0-9]+|arcsin|arccos|arctan|arctg|sqrt|cbrt|asin|acos|atan|sin|cos|tan|tg|pi|[abπ∛√()+*/^°-]|[^\s]/g) ?? [];
  if (found.length > 100) throw new Error('Сократи запись выражения.');
  return found;
}

export function evaluate(source, variables = {}) {
  const tokens = tokensFor(source);
  let index = 0;
  const peek = () => tokens[index];
  const read = () => tokens[index++];
  const isNumber = token => token !== undefined && /^(?:\d|\.)/.test(token) && !Number.isNaN(Number(token));
  const isFunction = token => Object.hasOwn(functions, token);
  const startsFactor = token => token !== undefined && (isNumber(token) || isFunction(token) || ['a', 'b', 'π', 'pi', '√', '∛', '('].includes(token));
  const close = () => {
    if (read() !== ')') throw new Error('Проверь, что у каждой открытой скобки есть закрытая.');
  };

  function atom() {
    const token = read();
    if (isNumber(token)) return Number(token);
    if (token === 'π' || token === 'pi') return Math.PI;
    if (token === 'a' || token === 'b') {
      if (!Object.hasOwn(variables, token)) throw new Error('В этом ответе нет буквенных параметров.');
      return variables[token];
    }
    if (token === '(') {
      const value = expression();
      close();
      return value;
    }
    if (token === '√' || token === '∛') return (token === '√' ? Math.sqrt : Math.cbrt)(atom());
    if (isFunction(token)) {
      if (read() !== '(') throw new Error('Аргумент функции запиши в скобках, например sqrt(11).');
      const value = expression();
      close();
      return functions[token](value);
    }
    throw new Error('Проверь запись. Доступны числа, скобки, дроби, степени и корни.');
  }

  function unary() {
    if (peek() === '+' || peek() === '-') return (read() === '-' ? -1 : 1) * unary();
    let value = atom();
    if (peek() === '°') { read(); value *= Math.PI / 180; }
    if (peek() === '^') { read(); value **= unary(); }
    return value;
  }

  function product() {
    let value = unary();
    while (peek() === '*' || peek() === '/' || startsFactor(peek())) {
      if (peek() === '/') { read(); value /= unary(); }
      else if (peek() === '*') { read(); value *= unary(); }
      else {
        if (isNumber(tokens[index - 1]) && isNumber(peek())) throw new Error('Между двумя числами укажи действие.');
        value *= unary();
      }
    }
    return value;
  }

  function expression() {
    let value = product();
    while (peek() === '+' || peek() === '-') value += (read() === '+' ? 1 : -1) * product();
    return value;
  }

  const value = expression();
  if (index !== tokens.length || !Number.isFinite(value)) throw new Error('Проверь скобки и арифметические знаки. Выражение должно иметь значение.');
  return value;
}

export function checkAnswer(task, answer) {
  try {
    if (task.symbolic && !/[aа]/i.test(answer)) return { format: 'Запиши общее выражение через a и b. Числа рядом с моделью нужны для эксперимента.' };
    if (task.symbolic && !/[bвб]/i.test(answer)) return { format: 'В общем выражении нужны оба параметра a и b.' };
    const samples = task.symbolic ? [{ a: 8, b: 4 }, { a: 11, b: 3 }, { a: 7.3, b: 2.1 }, { a: 2.9, b: 2.6 }, { a: 13.41, b: 1.83 }] : [{}];
    const correct = samples.every(values => {
      const expected = task.answer(values), actual = evaluate(answer, values);
      return Math.abs(expected - actual) < 1e-10 * Math.max(Math.abs(expected), 1);
    });
    return { correct };
  } catch (error) {
    return { format: error.message };
  }
}
