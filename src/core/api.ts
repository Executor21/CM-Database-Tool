// What the window may call: the library cm0102-core, and the ways out of this app.
export * from "../cm0102-core/db/api";
export { adaptSolve, dbProblems, dbSolve, oldGameYear, startYearOf, useStartYear, wholeGame } from "./solve";
export { importHistory, previewHistory } from "./winners";
