import { cutoutPaths } from "../components/cutoutPaths";

// Each cutout uses the same 100-unit artboard.
export const shapes = {
  ...cutoutPaths,
  check: "M8 51Q-2 39 10 30Q19 24 30 34L44 50L76 8Q86-2 96 8Q105 17 95 31L55 89Q44 103 32 85Z",
  person: "M50 46A22 22 0 1 1 51 46Q92 47 96 83Q98 95 84 95H15Q1 95 4 82Q8 48 50 46Z",
  chat: "M5 29Q4 9 28 9H74Q96 9 96 32V85Q94 99 82 88L66 73H27Q5 73 5 51Z",
  arrow:
    "M12 61Q0 58 6 45Q9 39 23 39L61 40L40 17Q34 9 42 4Q49 0 59 7L95 40Q105 50 94 61L56 94Q44 103 38 93Q34 87 42 78L61 60Z",
  steps:
    "M3 73Q2 53 23 52L34 53V43Q35 22 56 30L66 35V21Q67 2 83 4Q98 5 97 24V77Q97 99 77 96Q65 95 63 84Q44 108 32 84Q7 102 3 73Z",
};

type Cutout = [keyof typeof shapes, string, number, number, number, number];
// Shape, ink, horizontal and vertical center, width in percent, rotation.
export const left: Cutout[] = [
  ["flower", "gold", 19, 13, 25, 12],
  ["steps", "red", 49, 24, 24, -14],
  ["person", "green", 12, 42, 25, -27],
  ["flower", "sage", 82, 34, 24, 13],
  ["heart", "gold", 49, 54, 24, -15],
  ["seal", "blue", 81, 62, 23, 12],
  ["oval", "sky", 17, 67, 31, -23],
  ["ticket", "red", 19, 89, 29, -12],
  ["seal", "clay", 55, 85, 24, 18],
  ["star", "green", 3, 80, 15, 18],
];
export const right: Cutout[] = [
  ["arrow", "gold", 17, 33, 28, 32],
  ["person", "red", 45, 16, 21, -13],
  ["ticket", "gold", 79, 15, 23, 17],
  ["seal", "clay", 42, 43, 22, 6],
  ["oval", "sky", 73, 40, 25, -35],
  ["flower", "green", 17, 64, 25, 9],
  ["chat", "sage", 75, 64, 31, -11],
  ["person", "blue", 43, 81, 22, 14],
  ["star", "red", 77, 86, 22, -8],
  ["check", "green", 98, 33, 18, 10],
];

export type Pull = {
  button: HTMLButtonElement;
  id: number;
  startX: number;
  startY: number;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  inverse: DOMMatrix;
};

export const compactLeft: Cutout[] = [["flower", "sage", 50, 50, 54, -15]];
export const compactRight: Cutout[] = [["ticket", "gold", 50, 50, 56, 15]];
