// What walk-nav needs to know about this house. x = metres east, z = metres south, y = up. Made with the walk map in bayt-safar.json.
const url = (f) => new URL(f, import.meta.url).href, room = (level, x, z, yaw, en, ar, dot, dy = 0, id) => ({ level, x, z, yaw, dot, dy, id, name: { en, ar } });
const ROOMS = [ // same order as the numbers stored in bayt-safar.json
  room('G', 5.13, 3.63, -1.57, "Living room", "المجلس", [4, 2.9]),
  room('G', 2.63, 10.63, 0, "Entry hall", "المدخل", [2.5, 9]),
  room('G', 9.13, 6.63, 3.14, "Court", "الفناء", [9.7, 9]),
  room('G', 13.63, 9.13, -1.57, "Dining", "غرفة الطعام", [15.2, 8.9]),
  room('G', 15.38, 4.38, 0, "Kitchen", "المطبخ", [15.1, 2.9]),
  room('G', 8.13, 14.13, 2.1, "Bedroom", "غرفة النوم", [5.3, 15.1]),
  room('G', 11.63, 15.38, -1.57, "Bath", "الحمّام", [13.8, 15.2]),
  room('G', 20.13, 9.13, -1.57, "Pool terrace", "المسبح", [20, 9]),
  room('R', 9.13, 14.38, -1.57, "Roof terrace", "جلسة السطح", [9, 15]),
  room('G', -19.88, 10.63, -1.57, "Gate", "البوابة", [-16, 10.5]),
  room('G', -6.88, 14.63, -1.1, "Garden", "الحديقة", [-7, 16]),
];
export const HOUSE = {
  map: url('./bayt-safar.json'),
  levels: [
    { id: 'G', y: 0, name: { en: "Ground floor", ar: "الدور الأرضي" } },
    { id: 'R', y: 4.3, name: { en: "Roof", ar: "السطح" } },
  ],
  plans: { // box = the part of the site each picture shows: x0, z0, x1, z1
    G: { src: url('./plan-ground.webp'), box: [-17.5, -4, 31, 22], bg: '#c0ae88' },
    R: { src: url('./plan-roof.webp'), box: [-1, -1, 19, 19], bg: '#c0ae88' },
  },
  rooms: ROOMS,
};
