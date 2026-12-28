export type Stock = 'demu' | 'memu' | 'lhb' | 'icf' | 'humsafar';
/** days: 0 is Monday. t: hour of the day. pf: platform number in the printed timetable. */
export interface Service { no: string; hi: string; en: string; t: number; days: number[]; pf: number; from: [string, string]; to: [string, string] }
/** One stay of one rake at Godda. A null service is an empty rake going to or coming from the yard. */
export interface Visit { id: string; stock: Stock; pf: number; in: Service | null; inAt: number; out: Service | null; outAt: number }

const ALL = [0, 1, 2, 3, 4, 5, 6];
const NOT_SUN = [0, 1, 2, 3, 4, 5];
const GODDA: [string, string] = ['गोड्डा', 'Godda'];
const at = (h: number, m: number): number => h + m / 60;

type Row = [no: string, hi: string, en: string, kindHi: string, kindEn: string, h: number, m: number, days: number[], pf: number];
const ARRIVALS: Row[] = [
  ['73493', 'दुमका', 'Dumka', 'डेमू', 'DEMU', 5, 25, ALL, 1],
  ['18603', 'राँची', 'Ranchi', 'एक्सप्रेस', 'Express', 6, 20, [6, 2, 4], 2],
  ['18185', 'टाटानगर', 'Tatanagar', 'एक्सप्रेस', 'Express', 6, 20, [1], 2],
  ['13230', 'राजेंद्र नगर', 'Rajendra Nagar', 'एक्सप्रेस', 'Express', 6, 20, [5], 1],
  ['18619', 'राँची', 'Ranchi', 'इंटरसिटी', 'Intercity', 9, 25, ALL, 1],
  ['15090', 'गोमती नगर', 'Gomti Nagar', 'एक्सप्रेस', 'Express', 11, 20, [5], 2],
  ['53444', 'देवघर', 'Deoghar', 'पैसेंजर', 'Passenger', 12, 30, NOT_SUN, 3],
  ['73402', 'भागलपुर', 'Bhagalpur', 'डेमू', 'DEMU', 14, 3, ALL, 3],
  ['14050', 'दिल्ली', 'Delhi', 'एक्सप्रेस', 'Express', 15, 45, [1], 3],
  ['73491', 'दुमका', 'Dumka', 'डेमू', 'DEMU', 16, 25, ALL, 1],
  ['73412', 'हंसडीहा', 'Hansdiha', 'डेमू', 'DEMU', 19, 0, ALL, 1],
  ['22312', 'मुंबई एलटीटी', 'Mumbai LTT', 'एक्सप्रेस', 'Express', 20, 35, [4], 1],
  ['63141', 'सियालदह', 'Sealdah', 'मेमू', 'MEMU', 21, 30, ALL, 4],
  ['19603', 'दौराई', 'Daurai', 'एक्सप्रेस', 'Express', 22, 0, [0], 1],
  ['12350', 'नई दिल्ली', 'New Delhi', 'हमसफ़र', 'Humsafar', 22, 55, [2], 1],
];
const DEPARTURES: Row[] = [
  ['19604', 'दौराई', 'Daurai', 'एक्सप्रेस', 'Express', 5, 0, [1], 1],
  ['22311', 'मुंबई एलटीटी', 'Mumbai LTT', 'एक्सप्रेस', 'Express', 5, 30, [6], 1],
  ['73401', 'भागलपुर', 'Bhagalpur', 'डेमू', 'DEMU', 6, 40, ALL, 2],
  ['13229', 'राजेंद्र नगर', 'Rajendra Nagar', 'एक्सप्रेस', 'Express', 7, 15, [5], 1],
  ['63142', 'सियालदह', 'Sealdah', 'मेमू', 'MEMU', 9, 45, ALL, 4],
  ['14049', 'दिल्ली', 'Delhi', 'एक्सप्रेस', 'Express', 10, 5, [2], 3],
  ['53443', 'देवघर', 'Deoghar', 'पैसेंजर', 'Passenger', 13, 0, NOT_SUN, 3],
  ['12349', 'नई दिल्ली', 'New Delhi', 'हमसफ़र', 'Humsafar', 14, 5, [0], 2],
  ['15089', 'गोमती नगर', 'Gomti Nagar', 'एक्सप्रेस', 'Express', 14, 5, [5], 2],
  ['18186', 'टाटानगर', 'Tatanagar', 'एक्सप्रेस', 'Express', 14, 5, [1], 2],
  ['18604', 'राँची', 'Ranchi', 'एक्सप्रेस', 'Express', 14, 5, [6, 2, 4], 2],
  ['18620', 'राँची', 'Ranchi', 'इंटरसिटी', 'Intercity', 16, 5, ALL, 1],
  ['73492', 'दुमका', 'Dumka', 'डेमू', 'DEMU', 16, 40, ALL, 3],
  ['73411', 'हंसडीहा', 'Hansdiha', 'डेमू', 'DEMU', 17, 15, ALL, 2],
  ['73494', 'दुमका', 'Dumka', 'डेमू', 'DEMU', 20, 45, ALL, 1],
];
const service = (into: boolean) => ([no, hi, en, kindHi, kindEn, h, m, days, pf]: Row): Service => {
  const far: [string, string] = [hi, en];
  return { no, t: at(h, m), days, pf, from: into ? far : GODDA, to: into ? GODDA : far, hi: into ? `${hi}-गोड्डा ${kindHi}` : `गोड्डा-${hi} ${kindHi}`, en: into ? `${en}-Godda ${kindEn}` : `Godda-${en} ${kindEn}` };
};
export const arrivals = ARRIVALS.map(service(true));
export const departures = DEPARTURES.map(service(false));

/** Which rake goes out again as which train: matched by kind, platform and hours; the real links are not published. */
const TURNS: [string, string, Stock][] = [
  ['73493', '73401', 'demu'], ['18603', '18604', 'lhb'], ['18185', '18186', 'icf'], ['13230', '13229', 'icf'], ['18619', '18620', 'lhb'],
  ['15090', '15089', 'icf'], ['53444', '53443', 'icf'], ['73402', '73492', 'demu'], ['14050', '14049', 'lhb'], ['73491', '73411', 'demu'],
  ['73412', '73494', 'demu'], ['22312', '22311', 'lhb'], ['63141', '63142', 'memu'], ['19603', '19604', 'lhb'], ['12350', '12349', 'humsafar'],
];

const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** Every stay that begins between two moments, in hours since day 0. Rakes that would block a platform for long wait in the yard. */
export function visits(from: number, to: number): Visit[] {
  const out: Visit[] = [];
  for (const [a, d, stock] of TURNS) {
    const [come, go] = [arrivals.find((s) => s.no === a) as Service, departures.find((s) => s.no === d) as Service];
    for (let day = Math.floor(from / 24) - 7; day <= Math.floor(to / 24); day++) {
      if (!come.days.includes(mod(day, 7))) continue;
      const inAt = day * 24 + come.t;
      let left = day;
      while (left * 24 + go.t < inAt || !go.days.includes(mod(left, 7))) left++;
      const outAt = left * 24 + go.t;
      if (outAt - inAt < 13) { out.push({ id: `${a}/${day}`, stock, pf: come.pf, in: come, inAt, out: go, outAt }); continue; }
      out.push({ id: `${a}/${day}`, stock, pf: come.pf, in: come, inAt, out: null, outAt: inAt + 0.6 }, { id: `${d}/${left}`, stock, pf: go.pf, in: null, inAt: outAt - 1, out: go, outAt });
    }
  }
  return out.filter((v) => v.inAt >= from && v.inAt <= to).sort((p, q) => p.inAt - q.inAt);
}

/** The next time a service runs at or after a moment. */
export function next(s: Service, now: number): number {
  let day = Math.floor(now / 24);
  while (day * 24 + s.t < now || !s.days.includes(mod(day, 7))) day++;
  return day * 24 + s.t;
}
export const clock = (t: number): string => { const m = Math.round(mod(t, 24) * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
