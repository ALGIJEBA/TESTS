export const G = 10;
export const BAROMETER_G = 9.81;
export const MERCURY = 13595;
export const AIR_MOLAR_MASS = 0.029;
export const R = 8.31446261815324;
export const AREA = [0.03, 0.015, 0.005];
export const HULL = { mass: 500, area: 2.1, height: 0.7, cargo: 260 };
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

const ru = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 });
export const format = (n, digits) => digits === undefined ? ru.format(n) : n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
export const range = (key, label, unit, value, min, max, step) => ({ key, label, unit, value, min, max, step });
const choice = (key, label, value, options) => ({ key, label, value, options });
const metric = (key, label, unit, digits) => ({ key, label, unit, digits });
const graph = (title, x, y, domain, at, reading, options = {}) => ({ title, x, y, domain, at, reading, ...options });
const waterDensity = range('rho', 'Плотность жидкости', 'кг/м³', 1000, 700, 1250, 10);
const atmosphere = range('p0', 'Давление над жидкостью', 'кПа', 100, 80, 120, 1);

export function airPressure(p0, z, t) {
  return p0 * Math.exp(-AIR_MOLAR_MASS * BAROMETER_G * z / (R * t));
}

export function gasState(id, state) {
  const temperature = id === 'isothermal' ? 300 : state.temperature;
  const volume = id === 'isobaric' ? 4 * temperature / 300 : id === 'isochoric' ? 4 : state.volume;
  const pressure = 100 * 4 * temperature / (300 * volume);
  const amount = 400 / (R * 300);
  const concentration = amount * 6.02214076e23 / (volume * 0.001);
  const meanSquareSpeed = 3 * 1.380649e-23 * temperature / 4.65e-26;
  return { pressure, volume, temperature, amount, concentration, meanSquareSpeed };
}

const temperature = range('temperature', 'Температура газа', 'К', 300, 180, 600, 5);
const gasMetrics = [metric('pressure', 'Давление', 'кПа', 2), metric('volume', 'Объём', 'л', 2), metric('temperature', 'Температура', 'К')];

export const models = {
  box: {
    fields: [choice('face', 'Грань опоры', 0, ['0,30 × 0,10 м', '0,30 × 0,05 м', '0,10 × 0,05 м']), range('mass', 'Масса коробки', 'кг', 6, 1, 15, 0.5)],
    metrics: [metric('area', 'Площадь контакта', 'м²'), metric('force', 'Сила давления', 'Н'), metric('pressure', 'Давление', 'Па', 1)],
    compute(s) {
      const area = AREA[s.face], force = s.mass * G;
      return { area, force, pressure: force / area };
    },
    plots: [
      graph('Сила → давление', 'Сила F⊥, Н', 'Давление p, Па', [0, 150], (f, s) => f / AREA[s.face], v => [v.force, v.pressure], { note: 'Площадь контакта фиксирована.' }),
      graph('Площадь → давление', 'Площадь S, м²', 'Давление p, Па', [0.0045, 0.033], (area, s) => s.mass * G / area, v => [v.area, v.pressure], { note: 'Сила давления фиксирована.' })
    ]
  },
  vessels: {
    fields: [range('probe', 'Положение датчиков', '% глубины', 100, 10, 100, 1), range('depth', 'Глубина жидкости', 'м', 4, 0.5, 5, 0.1), waterDensity, range('area', 'Площадь дна широкого сосуда', 'м²', 0.03, 0.012, 0.06, 0.002), atmosphere],
    metrics: [metric('probeDepth', 'Глубина датчиков', 'м', 2), metric('gauge', 'Избыточное давление у датчиков', 'кПа', 2), metric('absolute', 'Абсолютное давление у датчиков', 'кПа', 2), metric('bottomPressure', 'Изб. давление на дне', 'кПа', 2), metric('bottomForce', 'Изб. сила на широкое дно', 'Н', 2)],
    compute(s) {
      const probeDepth = s.depth * s.probe / 100;
      const gauge = s.rho * G * probeDepth / 1000, bottomPressure = s.rho * G * s.depth / 1000;
      return { probeDepth, gauge, absolute: s.p0 + gauge, bottomPressure, bottomForce: bottomPressure * 1000 * s.area };
    },
    plots: [graph('Глубина → давление', 'Глубина h, м', 'Изб. давление p, кПа', [0, 5], (h, s) => s.rho * G * h / 1000, v => [v.probeDepth, v.gauge], { note: 'В каждом сосуде при той же глубине показание одинаково.' })]
  },
  press: {
    fields: [range('force', 'Сила на малом поршне', 'Н', 50, 10, 100, 5), range('small', 'Площадь малого поршня', 'см²', 5, 2, 20, 1), range('large', 'Площадь большого поршня', 'см²', 100, 25, 150, 5), range('rise', 'Ход большого поршня', 'см', 1, 0.5, 3, 0.5), range('load', 'Масса груза', 'кг', 90, 10, 160, 5), range('efficiency', 'КПД для расчёта работы', '%', 80, 50, 100, 5)],
    metrics: [metric('increase', 'Прибавка у каждого датчика', 'кПа', 2), metric('atA', 'Изб. давление у A', 'кПа', 2), metric('atB', 'Изб. давление у B', 'кПа', 2), metric('force2', 'Сила большого поршня', 'Н', 2), metric('stroke', 'Ход малого поршня', 'см', 2), metric('work', 'Входная работа', 'Дж', 2), metric('useful', 'Полезная работа при КПД', 'Дж', 2)],
    compute(s) {
      const increase = s.force / (s.small * 0.0001) / 1000;
      const force2 = s.force * s.large / s.small, stroke = s.rise * s.large / s.small;
      const work = s.force * stroke / 100;
      return { increase, atA: increase + 1.5, atB: increase + 4.5, force2, stroke, work, useful: work * s.efficiency / 100, lift: force2 >= s.load * G };
    }
  },
  oil: {
    fields: [choice('fluid', 'Жидкость в правой ветви', 0, ['Только вода', 'Вода и масло']), range('hOil', 'Высота масла', 'см', 20, 5, 36, 1), range('rhoOil', 'Плотность масла', 'кг/м³', 800, 650, 950, 10)],
    metrics: [metric('oil', 'Столб масла', 'см'), metric('water', 'Столб воды над линией сравнения', 'см', 2), metric('difference', 'Разность свободных уровней', 'см', 2), metric('levelP', 'Изб. давление на линии сравнения', 'кПа', 2)],
    compute(s) {
      const oil = s.fluid ? s.hOil : 0, water = oil * s.rhoOil / 1000;
      return { oil, water, difference: oil - water, levelP: s.rhoOil * G * oil / 100 / 1000 };
    }
  },
  barometer: {
    fields: [range('p0', 'Давление на уровне моря', 'кПа', 101.325, 80, 110, 0.025), range('z', 'Высота над Землёй', 'км', 0, 0, 10, 0.1), range('temperature', 'Температура воздуха', 'К', 288, 240, 320, 1)],
    metrics: [metric('pressure', 'Атмосферное давление', 'кПа', 2), metric('column', 'Столб ртути', 'мм', 1)],
    compute(s) {
      const pressure = airPressure(s.p0, s.z * 1000, s.temperature);
      return { pressure, column: pressure * 1e6 / (MERCURY * BAROMETER_G), z: s.z };
    },
    plots: [graph('Высота → давление', 'Высота z, км', 'Давление p, кПа', [0, 10], (z, s) => airPressure(s.p0, z * 1000, s.temperature), v => [v.z, v.pressure], {
      note: 'Изотермическая атмосфера с фиксированной температурой.',
      alternate: { title: 'Линейное приближение у земли', max: 1.5, at: (z, s) => s.p0 * (1 - AIR_MOLAR_MASS * BAROMETER_G * z * 1000 / (R * s.temperature)) }
    })]
  },
  manometer: {
    fields: [range('relative', 'Давление газа относительно атмосферы', 'кПа', 3, -8, 8, 0.5), range('p0', 'Атмосферное давление', 'кПа', 100, 85, 110, 1)],
    metrics: [metric('relative', 'Разность pгаза − pатм', 'кПа'), metric('difference', 'Перепад уровней', 'см'), metric('absolute', 'Абсолютное давление газа', 'кПа')],
    compute(s) { return { relative: s.relative, difference: Math.abs(s.relative) * 10, absolute: s.p0 + s.relative }; }
  },
  dynamometer: {
    fields: [range('depth', 'Глубина нижней грани', 'см', 14, -8, 60, 0.5), range('mass', 'Масса груза', 'кг', 3, 2.5, 8, 0.5), range('volume', 'Объём груза', 'л', 1, 0.5, 2, 0.1), waterDensity],
    metrics: [metric('immersedL', 'Погружённый объём', 'л', 3), metric('gravity', 'Сила тяжести', 'Н', 2), metric('buoyancy', 'Выталкивающая сила', 'Н', 2), metric('tension', 'Показание динамометра', 'Н', 2), metric('bottomP', 'Изб. давление снизу', 'кПа', 2), metric('topP', 'Изб. давление сверху', 'кПа', 2), metric('difference', 'Разность pснизу − pсверху', 'кПа', 2)],
    compute(s) {
      const size = Math.cbrt(s.volume / 1000), submerged = clamp(s.depth / 100, 0, size);
      const immersedL = size * size * submerged * 1000, gravity = s.mass * G, buoyancy = s.rho * G * immersedL / 1000;
      const bottomP = s.rho * G * Math.max(0, s.depth / 100) / 1000;
      const topP = s.rho * G * Math.max(0, s.depth / 100 - size) / 1000;
      return { size, immersedL, gravity, buoyancy, tension: gravity - buoyancy, bottomP, topP, difference: bottomP - topP, depth: s.depth };
    },
    plots: [graph('Погружение → сила Архимеда', 'Глубина нижней грани, см', 'Сила Fₐ, Н', [-8, 60], (depth, s) => models.dynamometer.compute({ ...s, depth }).buoyancy, v => [v.depth, v.buoyancy], { note: 'На горизонтальном участке груз целиком в воде.' })]
  },
  block: {
    fields: [range('body', 'Плотность бруска', 'кг/м³', 600, 300, 1500, 20), waterDensity],
    metrics: [metric('gravity', 'Сила тяжести', 'Н', 2), metric('fullBuoyancy', 'Сила Архимеда при полном погружении', 'Н', 2), metric('net', 'Равнодействующая вверх при отпускании', 'Н', 2), metric('fraction', 'Доля объёма под водой в итоге', '%', 1)],
    compute(s) {
      const gravity = s.body * 0.001 * G, fullBuoyancy = s.rho * 0.001 * G, net = fullBuoyancy - gravity;
      return { gravity, fullBuoyancy, net, fraction: Math.min(100, 100 * s.body / s.rho), outcome: net > 1e-8 ? 'Всплывёт' : net < -1e-8 ? 'Опустится на дно' : 'Останется на глубине' };
    }
  },
  ship: {
    fields: [range('cargo', 'Ящики на палубе', 'шт.', 0, 0, 4, 1), waterDensity],
    metrics: [metric('mass', 'Масса судна с грузом', 'кг'), metric('volume', 'Объём, необходимый для равновесия', 'м³', 3), metric('draft', 'Осадка для равновесия', 'м', 3), metric('reserve', 'Запас высоты до борта', 'м', 3)],
    compute(s) {
      const mass = HULL.mass + HULL.cargo * s.cargo, volume = mass / s.rho, draft = volume / HULL.area;
      return { mass, volume, draft, reserve: HULL.height - draft, floating: draft < HULL.height };
    }
  },
  balloon: {
    fields: [range('cargo', 'Масса оболочки и груза', 'кг', 8, 0, 16, 0.5), range('air', 'Плотность воздуха', 'кг/м³', 1.2, 0.7, 1.5, 0.05), range('gas', 'Плотность газа в оболочке', 'кг/м³', 0.2, 0.1, 0.6, 0.05), range('volume', 'Объём аэростата', 'м³', 10, 5, 20, 0.5)],
    metrics: [metric('buoyancy', 'Сила Архимеда', 'Н', 2), metric('gasWeight', 'Вес газа', 'Н', 2), metric('cargoWeight', 'Вес оболочки и груза', 'Н', 2), metric('net', 'Равнодействующая вверх', 'Н', 2)],
    compute(s) {
      const buoyancy = s.air * s.volume * G, gasWeight = s.gas * s.volume * G, cargoWeight = s.cargo * G;
      return { buoyancy, gasWeight, cargoWeight, net: buoyancy - gasWeight - cargoWeight };
    }
  },
  isothermal: {
    fields: [range('volume', 'Объём газа', 'л', 4, 1.5, 7, 0.1)], metrics: gasMetrics,
    compute: s => gasState('isothermal', s),
    plots: [graph('Изотерма', 'Объём V, л', 'Давление p, кПа', [1.5, 7], v => 400 / v, v => [v.volume, v.pressure], { note: 'Температура 300 К. Произведение pV постоянно.' })]
  },
  isochoric: {
    fields: [temperature], metrics: gasMetrics, compute: s => gasState('isochoric', s),
    plots: [graph('Изохора', 'Температура T, К', 'Давление p, кПа', [180, 600], t => 100 * t / 300, v => [v.temperature, v.pressure], { note: 'Объём 4 л. Давление пропорционально температуре в кельвинах.' })]
  },
  isobaric: {
    fields: [temperature], metrics: gasMetrics, compute: s => gasState('isobaric', s),
    plots: [graph('Изобара', 'Температура T, К', 'Объём V, л', [180, 600], t => 4 * t / 300, v => [v.temperature, v.volume], { note: 'Давление 100 кПа. Объём пропорционален температуре в кельвинах.' })]
  },
  aquarium: {
    fields: [range('sensor', 'Положение датчика', '% пути', 50, 0, 100, 1), range('depth', 'Глубина воды', 'м', 0.5, 0.2, 1.2, 0.05), range('area', 'Площадь каждой поверхности', 'м²', 0.2, 0.1, 0.6, 0.05), waterDensity],
    metrics: [metric('bottomP', 'Изб. давление на дне', 'кПа', 2), metric('wallPointP', 'Изб. давление у датчика на стенке', 'кПа', 2), metric('meanP', 'Среднее изб. давление на стенку', 'кПа', 2), metric('bottomForce', 'Изб. сила на дно', 'Н', 2), metric('wallForce', 'Изб. сила на стенку', 'Н', 2)],
    compute(s) {
      const bottomP = s.rho * G * s.depth / 1000, wallDepth = s.depth * s.sensor / 100;
      return { bottomP, wallPointP: bottomP * s.sensor / 100, meanP: bottomP / 2, bottomForce: bottomP * 1000 * s.area, wallForce: bottomP * 1000 * s.area / 2, wallDepth };
    },
    plots: [graph('Распределение по стенке', 'Глубина h, м', 'Изб. давление p, кПа', s => [0, s.depth], (h, s) => s.rho * G * h / 1000, v => [v.wallDepth, v.wallPointP], { fill: true, note: 'Среднее давление равно площади треугольника под графиком, делённой на глубину.' })]
  },
  pipe: {
    fields: [range('small', 'Сечение в узкой части', 'см²', 4, 3, 6, 0.5), range('large', 'Сечение в широкой части', 'см²', 8, 6, 10, 0.5), range('speed', 'Скорость в широкой части', 'м/с', 2, 1, 3, 0.25), waterDensity],
    metrics: [metric('speed1', 'Скорость в широкой части', 'м/с', 2), metric('speed2', 'Скорость в узкой части', 'м/с', 2), metric('p1', 'Статическое давление A', 'кПа', 2), metric('p2', 'Статическое давление B', 'кПа', 2), metric('drop', 'Разность pA − pB', 'кПа', 2)],
    compute(s) {
      const speed2 = s.speed * s.large / s.small, drop = s.rho * (speed2 ** 2 - s.speed ** 2) / 2000;
      return { speed1: s.speed, speed2, p1: 100, p2: 100 - drop, drop, small: s.small };
    },
    plots: [graph('Сечение → давление', 'Площадь S₂, см²', 'Давление p₂, кПа', [3, 6], (small, s) => models.pipe.compute({ ...s, small }).p2, v => [v.small, v.p2], { note: 'Горизонтальная труба. Плотность и входные условия фиксированы.' })]
  }
};

export function startingValues(id) {
  return Object.fromEntries(models[id].fields.map(field => [field.key, field.value]));
}

export function parseNumber(answer) {
  const text = answer.trim().replace(/\s/g, '').replace(',', '.').replace('−', '-');
  return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text) && Number.isFinite(Number(text)) ? Number(text) : null;
}
