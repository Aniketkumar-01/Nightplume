import { upgrade } from "./storage.js";
import { clock, taskKey, DAY } from "./clock.js";
export const exampleBuilds = [
  {
    name: "Blackbird",
    id: "example-a",
    label: "Current",
    arc: "Crime and Punishment",
    set: "Lost Radiance",
    atk: 2280,
    rate: 64.5,
    damage: 186,
    def: 798,
  },
  {
    name: "Blackbird",
    id: "example-b",
    label: "New modules",
    arc: "Crime and Punishment",
    set: "Lost Radiance",
    atk: 2210,
    rate: 75.2,
    damage: 172,
    def: 822,
  },
];
export function exampleProfile() {
  const d = upgrade();
  Object.assign(d, {
    confirmed: true,
    onboarded: true,
    nickname: "Mira",
    favorite: "Blackbird",
    favorites: ["Blackbird", "Mint", "Iroi"],
    levels: { Blackbird: 70, Mint: 52 },
    plans: structuredClone(exampleBuilds),
    wallet: {
      id: "demo",
      time: Date.now(),
      a: 1520,
      d: 3,
      standard: 0,
      keys: 0,
    },
    target: {
      name: "Nitsa",
      count: 30,
      end: Date.parse("2027-01-12T22:00Z"),
      banner: "1.6/banner-nitsa",
    },
    pixels: { value: 96, time: Date.now() },
    city: {
      value: 420,
      time: Date.now(),
      week: clock({ ...d, confirmed: true }).week,
    },
    calendar: [
      {
        name: "Check the event shop",
        id: "local",
        kind: "Events",
        end: Date.now() + DAY,
      },
    ],
  });
  for (const t of d.tasks.slice(0, 2)) d.checks[taskKey(t, clock(d))] = true;
  return d;
}
