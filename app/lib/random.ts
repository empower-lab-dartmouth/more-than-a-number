import { MAX_NUMBER } from "./people";
export const randomNumber = (not?: number) => {
  let n = not;
  while (n === not) n = 1 + Math.floor(Math.random() * MAX_NUMBER);
  return n!;
};
