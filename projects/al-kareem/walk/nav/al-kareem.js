// What walk-nav needs to know about this house. x = metres east, z = metres south, y = up. Made with the walk map in al-kareem.json.
const url = (f) => new URL(f, import.meta.url).href, room = (level, x, z, yaw, en, ar, dot, dy = 0, id) => ({ level, x, z, yaw, dot, dy, id, name: { en, ar } });
const ROOMS = [ // same order as the numbers stored in al-kareem.json
  room('G', 0.63, -1.63, 3.01, "Under the dome", "تحت القبة", [0, 0.6], 0.37),
  room('G', 8.63, -6.88, 2.27, "Prayer hall", "مصلى الرجال", [8, -3.5], 0.37),
  room('M', 6.13, -7.13, 2.53, "Women's mezzanine", "مصلى النساء", [-3, -8.3]),
  room('M', 9.13, -12.13, -0.57, "Women's stair", "درج النساء", [9.4, -13.5]),
  room('G', 11.38, -17.13, 1.6, "Women's entrance", "مدخل النساء", [10.6, -17], 0.37),
  room('G', 7.38, -15.63, 2.8, "Women's ablution", "وضوء النساء", [8.2, -13.6], 0.37),
  room('G', 1.63, -14.88, -1.59, "Men's ablution", "وضوء الرجال", [3.6, -14.8], 0.37),
  room('G', -2.13, -14.63, -2.96, "Back entrance", "المدخل الخلفي", [-3.6, -13.4], 0.37),
  room('G', 18.63, -8.38, 1.95, "Left side entrance", "المدخل الجانبي الأيسر", [17, -6.7], -0.23),
  room('G', -18.63, -8.38, -1.94, "Right side entrance", "المدخل الجانبي الأيمن", [-17, -6.7], -0.23),
  room('G', -1.13, 14.63, 0.94, "Minaret", "المئذنة", [-9.7, 11.6], -0.38),
  room('G', 8.63, 20.13, 0.47, "Front court", "الساحة الأمامية", [5.5, 11], -0.38),
  room('G', 27.63, 17.38, 0.87, "Arrival", "الوصول", [24, 13], -0.38),
];
const by = (en) => ROOMS.find((r) => r.name.en === en);
export const HOUSE = {
  map: url('./al-kareem.json'),
  levels: [
    { id: 'G', y: 0.68, band: 0.5, name: { en: "Ground floor", ar: "الدور الأرضي" } },
    { id: 'M', y: 4.6, name: { en: "Mezzanine", ar: "الميزانين" } },
  ],
  plans: { // box = the part of the site each picture shows: x0, z0, x1, z1
    G: { src: url('./plan-ground.webp'), box: [-30, -30, 33, 20], bg: '#a29a90' },
    M: { src: url('./plan-mezzanine.webp'), box: [-16, -19, 16, 5], bg: '#a29a90' },
  },
  rooms: ROOMS,
  tour: ["Arrival", "Front court", "Minaret", "Left side entrance", "Prayer hall", "Under the dome", "Back entrance", "Men's ablution", "Women's entrance", "Women's ablution", "Women's mezzanine"].map(by),
  start: { x: 27.6, y: 0.3, z: 17.4, yaw: 0.87, pitch: 0.09 },
  landings: [ // after a stair button: stair end x, y, z, then where to stand x, z and what to face
    [10.63, 1.05, -17.13, 10.63, -17.13, 1.57],
    [11.63, 4.6, -17.13, 10.88, -17.13, 2.88],
  ],
};
