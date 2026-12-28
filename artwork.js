// Publisher-hosted images from the Global character page. The second frame
// of each role-tab sprite is the colored portrait. Never send player data.
const origins = "https://nte.perfectworld.com/public/";
export const poster = origins + "m/images/main260930/role-poster-heiyu.png";
const faces = {
  Nitsa: "261223/nx",
  Exe: "261202/exe",
  Elyms: "261111/yem",
  "Akane Rin": "261021/mingyin",
  Blackbird: "260930/heiyu",
  Linko: "260909/lingke",
  Zankou: "260819/canhong",
  Iroi: "260729/yi",
  Shinku: "260708/zhen",
  Chaos: "260618/ka",
  Lacrimosa: "260603/an",
  Hotori: "260513/xun",
  Zero: "260402/zero-female",
  Mint: "260402/mint",
  Nanally: "260402/nanally",
  Chiz: "260402/xiaozhi",
  Jiuyuan: "260402/jiuyuan",
  Hathor: "260402/hasuoer",
  Baicang: "260402/baicang",
  Fadia: "260402/fadiya",
  Daffodill: "260402/dfde",
  Sakiri: "260402/zaowu",
};
export function portrait(name) {
  const file = Object.prototype.hasOwnProperty.call(faces, name) && faces[name];
  if (!file) return "";
  const [date, id] = file.split("/");
  return origins + "images/main" + date + "/role-tab-" + id + ".png";
}

// A set of small painted objects for the five shortcuts. Shared navy ink,
// warm four-point star and pale highlights echo the tab bar.
const objects = {
  characters: `<g transform="rotate(12 28 26)"><rect x="16" y="8" width="28" height="37" rx="5" fill="#7465be"/><rect x="19" y="11" width="22" height="31" rx="3" fill="#b7a2fd"/></g>
  <g transform="rotate(-9 21 26)"><rect x="6" y="9" width="29" height="37" rx="5" fill="#413562"/><rect x="6" y="6" width="29" height="37" rx="5" fill="#e8dfff"/><rect x="9" y="9" width="23" height="31" rx="3" fill="#9576d5"/><path fill="#3e305d" d="M10 40V34Q12 28 17 28L15 26Q12 15 21 15Q29 15 26 26L24 28Q30 30 31 34V40"/><path fill="#f5eeff" d="M14 22Q15 13 21 13L25 14L23 16L30 21Q21 19 11 24Z"/></g>`,
  calendar: `<g transform="rotate(7 26 25)"><rect x="7" y="11" width="37" height="34" rx="7" fill="#9d4e51"/><rect x="6" y="9" width="37" height="32" rx="6" fill="#fff2d4"/><path fill="#ff856e" d="M6 21V15Q6 9 12 9H37Q43 9 43 15V21Z"/><path d="M15 6V14M33 6V14" stroke="#7c4161" stroke-width="5"/><path d="M15 5V12M33 5V12" stroke="#ffe495" stroke-width="3"/><path d="M13 27H15M22 27H24M31 27H33M13 34H15M22 34H24" stroke="#be7972" stroke-width="4"/><path fill="#e99947" d="M33 29L38 34L33 39L28 34Z"/></g>`,
  exploration: `<path fill="#5287a2" d="M4 41L9 16L21 11L33 16L43 12L48 39L34 45L20 40L6 45Z"/><path fill="#8edecc" d="M4 41L9 15L21 10L33 15L43 11L48 36L34 42L20 37Z"/><path fill="#3aab9f" d="M21 11L20 37L34 42L33 15Z"/><path d="M9 36L19 28L31 34L43 24" fill="none" stroke="#e6ffdf" stroke-width="3"/><path fill="#173856" d="M26 33Q11 21 15 11Q18 4 26 4Q38 4 38 16Q37 23 26 33"/><path fill="#ffd274" d="M26 29Q14 18 18 10Q21 5 26 5Q35 5 35 14Q35 20 26 29"/><circle cx="26" cy="14" r="5" fill="#473763"/>`,
  records: `<path fill="#c58035" d="M9 12H4Q4 30 20 29V24Q9 25 8 16H14ZM42 12H48Q47 30 32 29V24Q43 25 44 16H38ZM23 28H29V39H23Z"/><path fill="#ffca61" d="M11 9H41Q40 32 26 33Q12 31 11 9M17 38H35L39 44H13Z"/><path fill="#e99637" d="M33 11H41Q40 32 26 33Q33 26 33 11"/><path d="M11 9H41M17 14L18 20" stroke="#ffefb6" stroke-width="4"/><path fill="#914e42" d="M26 13L31 20L26 27L21 20Z"/><path d="M13 44H39" stroke="#a46455" stroke-width="4"/>`,
  guides: `<g transform="rotate(-8 26 25)"><rect x="8" y="9" width="33" height="37" rx="5" fill="#36466a"/><rect x="10" y="10" width="29" height="33" rx="3" fill="#e1f4ff"/><path fill="#689bee" d="M8 42V11Q8 6 14 6H37Q41 6 41 10V38H14Q9 38 8 42"/><path d="M14 8V36" stroke="#a2d4ff" stroke-width="3"/><path fill="#ffe097" d="M27 39H34V48L30 45L27 48Z"/><path fill="#ecffff" d="M18 32L23 24Q22 14 38 12L36 20L31 21L34 23L24 26Z"/></g>`,
};
export function toolArt(id) {
  return (
    '<svg viewBox="0 0 52 52" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">' +
    objects[id] +
    '<path fill="#ffea9c" stroke="#171829" stroke-width="1" d="M42 1Q43 8 50 9Q43 10 42 17Q41 10 34 9Q41 8 42 1"/></svg>'
  );
}
