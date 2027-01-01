// =====================================================================
// PLANS — what is where in each room
// =====================================================================
// RULES FOR EVERY ROOM, old and new:
//   - The room itself has to show you how it is solved, through its
//     furniture and its paintings. No words or signs on the walls.
//   - Clues are hidden in the things you open (places.js): notes to read
//     and pictures to look at. Some places are empty.
//   - Whatever opens can be shut again.
//   - Never show an example with made-up numbers. It looks like a mistake.
//   - Everything you can reach does something when you touch it (things.js).
//   - Look at a clue and you notice what it means (puzzle.clues).
//   - The ? button is only a backup. Nobody should have to press it.
//   - Simple needs no math. Normal goes up to algebra and geometry.
//     Genius goes on to physics and calculus.
//   - The answer changes every game.
// Areas are places you can walk: [left, right, near, far].
// Where two areas overlap, there is a way through.
import { createPuzzle } from "./puzzle.js";
import { createShadows } from "./shadows.js";
import { createPlanets, loadMachine } from "./planets.js";
import { createHouse, loadHouse } from "./house.js";
import { createMarket, loadMarket } from "./market.js";
import { createStation, loadStation } from "./station.js";
import { createSchool, loadSchool } from "./school.js";

const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));

export const PLANS = {
  1: {
    firstClue: 0, // which place in places.js always holds the first clue (counting from 0)
    number: 1, fog: 0.2, name: "The Scale", folder: "./room/", hasFloorMap: true, createPuzzle,
    tints: { wall: "#e3e5ea", dark: "#ffffff", beam: "#7d8a92", rust: "#a3aaae", pipe: "#8f9598", gold: "#ffeed0", haz: "#e6dfd8", grate: "#ccc8c4", ceil: "#9fa1a9", wood: "#dfd8d2" }, glows: {},
    saturn: { at: [44, 43, 9], seenFrom: [0, 6, 1.6] },
    start: [0.2, 1.7, 0], home: [-13.2, 0.8], portal: [0, 13.0, 2.28], leaveAt: (x, forward) => forward > 12.75,
    areas: [[-3.95, 3.95, 0.35, 11.45], [-16, -3.9, 0.36, 1.24]], opens: [-1.35, 1.35, 11.0, 13.2],
    solids: [[-4.6, -3.85, 5.0, 5.8], [3.05, 4.6, 0.3, 1.65], [3.25, 4.6, 1.75, 2.75], [-4.6, -3.2, 7.1, 8.1], [-4.6, -3.45, 9.6, 11.35], [2.98, 4.6, 9.5, 10.55], [-0.5, 0.55, 10.05, 11.05]],
    heightAt: () => 0, isTucked: (x) => x < -4, isWet: (x) => x > -1 && x < 3.4,
    // The lamps that still work: [left/right, forward, height, color, how far it reaches]
    lamps: [[-1.3, 3, 3.55, "#cfeaff", 1.7], [-1.6, 7.9, 3.55, "#cfeaff", 1.7]],
    // Theater curtains that come down as your mind goes: [left/right, forward, width, turn]
    curtains: [[-3.82, 8.2, 5.6, 90], [3.82, 2.6, 4.2, -90], [0, 0.42, 7.6, 180], [3.82, 11.4, 4, -90]],
  },
  2: {
    firstClue: 0, // which place in places.js always holds the first clue (counting from 0)
    number: 2, fog: 0.11, name: "The Theater", folder: "./theater/", hasFloorMap: false, createPuzzle: createShadows,
    tints: { plaster: "#cdbfb1", boards: "#c4b5aa", planks: "#d9d4ce", carpet: "#ffffff", velvet: "#cfaaaa", gold: "#ffeed0", wood: "#dfd8d2", rust: "#a3aaae", dark: "#c0c0c0", pipe: "#8f9598", beam: "#7d8a92", ceil: "#9fa1a9" },
    glows: { bulb: ["#ff9e47", 6], cold: ["#cfeeff", 7] },
    saturn: { at: [6, 20, 60], seenFrom: [0, 11.4, 0] },
    start: [0, 1.1, 0], home: [-5.75, 6.7], portal: [0, 25.55, 2.65], leaveAt: (x, forward) => forward > 24.6,
    areas: [
      [-3.65, 3.65, 0.6, 5.2], [-0.72, 0.72, 5.0, 7.0], // lobby, doorway
      [-6.05, 6.05, 6.1, 17.6], // the hall with the seats
      [1.85, 2.95, 16.6, 18.6], [-2.95, -1.85, 16.6, 18.6], // steps up to the stage
      [-6.05, 6.05, 18.3, 22.85], // the stage
      [5.9, 7.4, 20.5, 21.2], [7.0, 10.35, 17.7, 23.7], [7.0, 11.35, 15.7, 17.9], [7.0, 11.35, 14.2, 15.9], [5.9, 7.4, 14.7, 15.6], // dressing room, and round to the hall
      [-7.4, -5.9, 20.5, 21.2], [-11.3, -7.0, 18.95, 23.8], // prop room
    ],
    opens: [-1.9, 1.9, 22.6, 25.1],
    solids: [[-5.05, -0.95, 7.9, 14.95], [0.95, 5.05, 7.9, 14.95], [-4.0, -2.4, 3.05, 4.75], [1.6, 1.85, 1.6, 4.35], // seats, ticket booth, rope
      [4.6, 6.6, 18.1, 18.95], [-6.6, -4.6, 18.1, 18.95], [-0.25, 0.25, 16.95, 17.45], // stage frame, the lamp
      [-6.4, -5.5, 15.9, 16.95], [7.45, 8.6, 22.9, 23.6], [10.05, 11.2, 14.4, 15.0], [-11.4, -10.45, 22.2, 23.9], [7.1, 7.6, 18.2, 20.0]], // trunks, crates, clothes
    heightAt: (x, forward) => {
      if (x > 6.6) return forward < 17.9 && !(forward > 20) ? clamp((forward - 15.9) / 1.7) * 0.9 : 0.9;
      if (x < -6.6) return 0.9;
      if (forward < 18 && Math.abs(Math.abs(x) - 2.4) < 0.7) return clamp((forward - 16.7) / 1.2) * 0.9;
      return forward < 18 ? 0 : 0.9;
    },
    isTucked: () => false, isWet: () => false,
    brightnessAt: (x, forward) => (forward < 5.6 ? 0.16 : x > 6.6 ? 0.2 : x < -6.6 ? 0.12 : forward > 18 ? 0.07 : 0.06),
    lamps: [[0.2, 2.9, 2.6, "#ffb066", 1.9], [10.3, 20.4, 2.5, "#ffb066", 2.4], [-8.9, 21, 3.7, "#cfeaff", 1.7]],
    curtains: [[-6.1, 12.5, 6, 90], [6.1, 10, 6, -90], [0, 5.95, 10, 0], [0, 0.35, 7, 180]],
  },
  3: {
    firstClue: 8, // which place in places.js always holds the first clue (counting from 0)
    number: 3, fog: 0.13, name: "The Planets", folder: "./planets/", hasFloorMap: false, createPuzzle: createPlanets, loadExtra: loadMachine, ringLight: 0.4,
    tints: { marble: "#aeaeb4", night: "#5b6b86", plaster: "#cdbfb1", planks: "#d9d4ce", carpet: "#ffffff", velvet: "#cfaaaa", gold: "#ffeed0", wood: "#dfd8d2", rust: "#a3aaae", dark: "#ffffff", pipe: "#8f9598", beam: "#7d8a92", ceil: "#9fa1a9", grate: "#ccc8c4" },
    glows: { bulb: ["#ff9e47", 6], cold: ["#cfeeff", 7] },
    saturn: { at: [4, 62, 47], seenFrom: [0, 10, 1.6] },
    start: [0, 0.9, 0], home: [-13, 3.0], portal: [0, 25.65, 2.1], leaveAt: (x, forward) => forward > 24.6,
    areas: [
      [-1.0, 1.0, 0.5, 5.6], // the way in
      [-3.2, 3.2, 5.2, 22.7], [-4.9, 4.9, 6.5, 21.5], [-6.3, 6.3, 7.8, 20.2], [-7.6, 7.6, 9.6, 18.4], [-8.7, 8.7, 11.6, 16.4], // the round room
      [8.4, 10.4, 13.25, 14.75], [10.15, 15.8, 11.0, 17.0], // the study
      [-10.4, -8.4, 13.25, 14.75], [-16.9, -10.0, 10.3, 18.1], // the gear room
      [-13.7, -12.1, 2.1, 10.6], [-13.7, -0.8, 2.15, 3.65], // the back passage
    ],
    opens: [-2.2, 2.2, 22.4, 25.2],
    solids: [[-0.72, 0.72, 6.05, 6.75], [-0.9, 0.9, 13.1, 14.9], [-5.3, -4.1, 18.0, 19.2], [14.05, 15.15, 12.85, 15.15], [15.2, 15.8, 13.7, 14.3], [-16.7, -14.55, 12.95, 16.55], [-11.95, -10.2, 17.1, 18.1], [-10.75, -9.95, 10.4, 12.0], [10.15, 10.85, 16.1, 17.3], [5.2, 6.1, 19.5, 20.5]],
    heightAt: () => 0, isTucked: () => false, isWet: () => false,
    brightnessAt: (x, forward) => (x > 9 ? 0.2 : x < -9.5 ? 0.14 : 0.1),
    lamps: [[0, 2.2, 2.2, "#ffb066", 1.5], [14.6, 13.4, 2.0, "#ffb066", 3.2], [-13.9, 14.2, 4.3, "#cfeaff", 2.2]],
    curtains: [[-6.2, 20.4, 5, 45], [6.2, 20.4, 5, -45], [6.4, 7.7, 5, -135], [-6.4, 7.7, 5, 135]],
  },
  4: {
    firstClue: 9, // which place in places.js always holds the first clue (counting from 0)
    number: 4, fog: 0.2, name: "The House", folder: "./house/", hasFloorMap: false, createPuzzle: createHouse, loadExtra: loadHouse, ringLight: 0.5,
    tints: { paper: "#ccbda8", tile: "#ffffff", paint: "#c7b899", linen: "#ffffff", planks: "#d9d4ce", carpet: "#d9a878", velvet: "#cfaaaa", plaster: "#cdbfb1", gold: "#ffeed0", wood: "#dfd8d2", rust: "#a3aaae", dark: "#ffffff", beam: "#7d8a92" },
    glows: { bulb: ["#ff9e47", 6], cold: ["#cfeeff", 7] },
    saturn: { at: [-62, 14, 13], seenFrom: [0, 6.7, 1.6] },
    start: [0, 1.0, 0], home: [-12.6, 8.6], portal: [0, 12.9, 1.95], leaveAt: (x, forward) => forward > 11.9,
    areas: [
      [-1.05, 1.05, 0.45, 3.1], [-0.5, 0.5, 2.8, 3.6], // front hall
      [-3.65, 3.65, 3.5, 9.95], // living room
      [3.4, 4.8, 7.85, 8.75], [4.55, 8.1, 4.9, 10.1], // kitchen
      [-4.7, -3.4, 8.2, 9.0], [-12.9, -4.5, 8.15, 9.05], // back hall
      [-8.0, -7.4, 8.8, 9.9], [-9.9, -5.3, 9.75, 13.1], // bedroom
    ],
    opens: [-1.75, 1.75, 9.6, 12.5],
    solids: [[-1.2, 1.2, 5.95, 6.7], [-0.6, 0.6, 7.4, 8.0], [1.28, 1.72, 6.14, 6.56], [-2.75, -1.95, 7.0, 7.8], [-3.7, -3.35, 9.6, 9.9], // sofa, table, phone, chair, lamp
      [3.3, 4.0, 4.1, 6.7], [2.95, 4.0, 3.2, 3.55], [1.85, 2.45, 3.2, 3.62], [3.1, 3.6, 6.87, 7.23], [-0.78, 0.78, 9.47, 10.1], // fire, books, clock, coal, television
      [7.55, 8.3, 5.5, 8.15], [7.55, 8.3, 8.2, 9.05], [7.5, 8.3, 4.8, 5.6], [5.05, 6.45, 8.3, 9.65], // kitchen
      [-7.1, -5.5, 11.0, 13.2], [-7.65, -7.15, 12.6, 13.1], [-10.0, -9.4, 10.9, 12.3], [-6.85, -5.75, 10.35, 10.9], [-1.2, -0.95, 1.8, 2.6]],
    heightAt: () => 0, isTucked: (x) => x < -4.6 && x > -13, isWet: () => false,
    brightnessAt: (x, forward) => (x > 4.3 ? 0.3 : x < -4.5 ? (forward > 9.4 ? 0.12 : 0.04) : 0.12),
    lamps: [[0, 1.6, 2.35, "#ffb066", 1.3], [6.2, 7.2, 2.4, "#cfeaff", 1.9], [-7.4, 12.6, 0.9, "#ffb066", 1.5]],
    curtains: [[-3.75, 5.6, 4, 90], [3.2, 5.4, 4, -90], [0, 3.4, 6, 180], [0, 10.0, 6, 0]],
  },
  5: {
    firstClue: 0, // which place in places.js always holds the first clue (counting from 0)
    number: 5, fog: 0.12, name: "The Market", folder: "./market/", hasFloorMap: false, createPuzzle: createMarket, loadExtra: loadMarket, ringLight: 0.45,
    tints: { labels: "#ffffff", goods: "#ffffff", tile: "#ccc7b3", paint: "#ccc4a8", plaster: "#d2c9b4", planks: "#d9d4ce", carpet: "#cfa28c", velvet: "#cfaaaa", gold: "#ffeed0", wood: "#dfd8d2", rust: "#a3aaae", dark: "#ffffff", beam: "#7d8a92", haz: "#e6dfd8", ceil: "#9fa1a9" },
    glows: { bulb: ["#ff9e47", 6], cold: ["#e2f5ea", 4.5], ice: ["#a9c3cb", 0] },
    saturn: { at: [0, -60, 13], seenFrom: [0, 6, 1.6] },
    start: [0, 1.0, 0], home: [11.2, 17.6], portal: [0, 20.3, 1.95], leaveAt: (x, forward) => forward > 19.3,
    areas: [
      [-1.05, 1.05, 0.45, 3.3], [-7.6, 7.6, 3.1, 8.2], // the way in, the front of the store
      [-1.25, 1.25, 7.9, 14.8], [-4.4, -2.65, 7.9, 14.8], [2.65, 4.4, 7.9, 14.8], [-6.8, -5.8, 7.9, 14.8], [5.8, 6.95, 7.9, 14.8], // between the shelves
      [-7.6, 7.6, 14.5, 17.1], // the back of the store
      [-8.7, -7.4, 4.85, 5.35], [-12.1, -8.5, 3.3, 7.1], // the office
      [7.4, 8.8, 15.45, 15.95], [8.6, 12.2, 13.9, 18.6], // the stock room
    ],
    opens: [-1.2, 1.2, 16.9, 19.9],
    solids: [[2.72, 3.65, 3.5, 7.25], [-3.65, -2.72, 3.5, 7.25], [7.25, 8, 3.7, 6.3], // checkouts, bread
      [1.52, 2.38, 7.7, 8.2], [-2.38, -1.52, 7.7, 8.2], [-2.2, -1.65, 4.95, 5.75], [-2.05, -1.45, 3.3, 4.25], // piles, carts
      [-6.95, -3.95, 16.35, 17.3], [4.3, 6.55, 16.4, 17.3], [2.68, 3.02, 15.08, 15.42], // fish, freezers, bucket
      [-11.35, -9.65, 6.62, 7.3], [-10.7, -10.3, 5.95, 6.35], [-12.4, -11.8, 5.45, 6.05], [-12.4, -11.7, 3.6, 4.4], // desk, stool, files, safe
      [11.4, 12.4, 13.8, 14.8], [8.65, 9.55, 17.85, 18.75], [12.05, 12.6, 16.1, 17.9]],
    heightAt: () => 0, isTucked: (x) => x > 8.4, isWet: () => false,
    brightnessAt: (x, forward) => (x < -8.3 ? 0.08 : x > 8.3 ? 0.03 : forward < 3 ? 0.2 : 0.2),
    lamps: [[2.3, 5.2, 3.0, "#eafff0", 1.9], [0, 10.6, 3.0, "#eafff0", 1.5], [-9.9, 6.7, 1.1, "#ffb066", 1.8]],
    curtains: [[-7.7, 9, 5, 90], [7.0, 11, 5, -90], [0, 3.0, 7, 180], [-3.5, 14.6, 4, 0]],
  },
  6: {
    firstClue: 0, // which place in places.js always holds the first clue (counting from 0)
    number: 6, fog: 0.085, name: "The Station", folder: "./station/", hasFloorMap: false, createPuzzle: createStation, loadExtra: loadStation, ringLight: 0.45,
    // ["color", "enamel"] means: the enamel paint, in this color
    tints: { asphalt: "#ffffff", sand: "#d8c6b0", pump: ["#d9301f", "enamel"], car: ["#4f9aa0", "enamel"], shell: ["#fff0cf", "enamel"], labels: "#ffffff", goods: "#ffffff", wall: "#e3e5ea", tile: "#ccc7b3", paint: "#ccc4a8", plaster: "#d2c9b4", planks: "#d9d4ce", gold: "#ffeed0", wood: "#dfd8d2", rust: "#a3aaae", dark: "#ffffff", beam: "#8a979e", haz: "#e6dfd8", ceil: "#9fa1a9" },
    glows: { bulb: ["#ff9e47", 6], cold: ["#e2f5ea", 4.5] },
    saturn: { at: [20, 62, 27], seenFrom: [0, 4, 1.6] },
    start: [1.4, -2.0, 0.12], home: [-8.6, 19.0], portal: [0, 17.9, 1.55], leaveAt: (x, forward) => forward > 16.8 && Math.abs(x) < 2,
    areas: [
      [-11.9, 11.9, -2.7, 13.3], // outside
      [-4.0, -3.5, 12.6, 14.9], [-8.7, -2.4, 14.5, 17.75], [-6.8, -6.3, 17.5, 18.6], [-9.4, -4.9, 18.3, 20.4], // the shop and the washroom
      [3.7, 6.3, 12.6, 14.9], [2.5, 9.5, 14.5, 20.4], // the workshop
    ],
    opens: [-1.35, 1.35, 13.0, 17.4],
    solids: [[-3.72, -2.68, 3.3, 10.35], [-0.95, 0.95, 4.8, 9.6], [7.72, 8.68, 3.72, 4.68], [-10.75, -7.25, 0.8, 1.05], // pumps, car, telephone, billboard
      [-2.88, -2.02, 13.36, 14], [2.0, 3.1, 13.28, 14], [6.72, 8.48, 12.95, 14], [-7.16, -6.64, 3.14, 3.66], [4.42, 4.78, 11.42, 11.78], [-10.05, -9.15, 9.4, 11.0], // drinks, ice, skip, bin, air, bench
      [-11.5, -10.1, -2.1, -1.1], [10.4, 11.4, 9.1, 10.1], [10.9, 11.7, 0.8, 1.6], [-12.2, -10.8, 10.9, 12.1], // rocks
      [-4.8, -2.4, 16.82, 17.45], [-9.7, -8.8, 14.5, 17.5], [-8.3, -5.6, 14.4, 15.05], [-8.45, -7.45, 17.28, 18], [-5.3, -4.5, 14.4, 15.1], // shop
      [-9.15, -8.65, 20.0, 20.6], [-7.35, -6.65, 20.2, 20.6], [-8.26, -8.14, 19.3, 20.6], // washroom
      [4.6, 8.2, 19.92, 20.6], [9.02, 9.7, 18.05, 19.15], [8.4, 9.2, 14.9, 16.4], [2.4, 3.1, 14.8, 16.2], [2.35, 4.1, 19.55, 20.5], [3.92, 6.08, 15.7, 18.7]], // workshop
    heightAt: () => 0, isTucked: (x, forward) => x < -2.2 && forward > 18.1, isWet: () => false,
    brightnessAt: (x, forward) => (forward > 18.1 && x < -2.2 ? 0.05 : forward > 14.2 ? (x < -2.2 ? 0.2 : 0.09) : x > -6 && x < 2.6 && forward > 3 && forward < 10.6 ? 0.2 : 0.07),
    lamps: [[-1.0, 4.9, 3.3, "#eafff0", 1.9], [-4.7, 8.7, 3.3, "#eafff0", 1.8], [-6.0, 16.0, 2.8, "#eafff0", 1.6], [3.6, 18.6, 2.0, "#ffb066", 1.3]],
    curtains: [[-6.2, 7, 7, 90], [4.4, 7, 7, -90], [0, 11.6, 9, 0], [0, 1.2, 9, 180]],
  },
  7: {
    firstClue: 0, // which place in places.js always holds the first clue (counting from 0)
    number: 7, fog: 0.1, name: "The School", folder: "./school/", hasFloorMap: false, createPuzzle: createSchool, loadExtra: loadSchool, ringLight: 0.45,
    tints: { parquet: "#ffffff", slate: "#ffffff", mint: ["#8fb59c", "enamel"], car: ["#4f9aa0", "enamel"], pump: ["#d9301f", "enamel"], plaster: "#dccfb0", tile: "#ccc7b3", paint: "#ccc4a8", planks: "#d9d4ce", carpet: "#cfa28c", velvet: "#cfaaaa", sand: "#d8c6b0", gold: "#ffeed0", wood: "#dfd8d2", rust: "#a3aaae", dark: "#ffffff", beam: "#8a979e", pipe: "#8f9598" },
    glows: { bulb: ["#ff9e47", 6], cold: ["#e2f5ea", 4.5] },
    saturn: { at: [60, 17, 24], seenFrom: [0, 9.5, 1.6] },
    start: [0, 1.15, 0], home: [6.9, 5.4], portal: [0, 16.05, 1.55], leaveAt: (x, forward) => forward > 14.95,
    areas: [
      [-8.3, 8.3, 0.5, 2.95], // the hall
      [-0.6, 0.6, 2.7, 3.9], [-4.45, 4.45, 3.75, 12.95], // the classroom
      [-6.9, -6.4, 2.7, 3.9], [-8.3, -5.25, 3.7, 10.85], [-5.5, -4.2, 9.7, 10.2], // the library, and round to the classroom
      [6.8, 7.3, 2.7, 3.9], [5.3, 8.3, 3.7, 6.1], // the closet
    ],
    opens: [-1.35, 1.35, 12.6, 15.5],
    solids: [[-6.6, -1.7, 0, 0.72], [1.7, 6.6, 0, 0.72], [-4.11, -3.65, 0.6, 1.08], [-0.25, 0.25, 0, 0.3], [3.35, 5.25, 2.78, 3.2], [-4.58, -4.02, 2.95, 3.2], // lockers, one open door, bench, fountain
      ...[5.5, 7.4, 9.3].flatMap((forward) => [[-3.18, -1.22, forward - 0.72, forward + 0.25], [1.22, 3.18, forward - 0.72, forward + 0.25]]), [0.3, 0.85, 8.1, 8.75], // desks, and the chair on the floor
      [-3.85, -2.15, 11.2, 11.97], [-3.22, -2.78, 12.15, 12.6], [-4.6, -1.4, 3.4, 3.75], [1.5, 4.15, 3.4, 3.8], // the teacher's desk, low shelf, coats
      [-8.7, -8.25, 3.9, 10.0], [-5.3, -4.9, 3.85, 8.65], [-7.22, -6.28, 6.73, 8.47], [-7.68, -7.2, 7.05, 7.55], [-6.3, -5.84, 7.78, 8.22], [-7.42, -5.78, 10.55, 11.2], [-8.55, -7.78, 10.35, 11.2], // shelves, table, chairs, card drawers, crate
      [7.62, 8.7, 3.65, 4.66], [5.0, 5.9, 3.5, 4.38], [5.85, 6.55, 5.9, 6.5], [7.52, 8.3, 5.62, 6.4], [5.0, 5.65, 5.4, 6.4]], // closet
    heightAt: () => 0, isTucked: (x, forward) => x > 5 && forward > 3.5, isWet: () => false,
    brightnessAt: (x, forward) => (forward < 3.3 ? 0.16 : x > 5 ? 0.06 : x < -5 ? 0.06 : 0.14),
    lamps: [[-4.2, 1.75, 3.0, "#eafff0", 1.8], [4.2, 1.75, 3.0, "#eafff0", 1.8], [2.2, 6.2, 3.3, "#eafff0", 1.9], [-2.2, 10.2, 3.3, "#eafff0", 1.9], [-6.75, 7.4, 1.1, "#ffb066", 1.5]],
    curtains: [[-4.6, 6.0, 5, 90], [4.6, 5.2, 4, -90], [0, 3.55, 8, 180], [-3.4, 13.1, 3, 0]],
  },
};
