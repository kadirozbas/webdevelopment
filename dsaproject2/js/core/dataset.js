export const randomArray = (n = 30, min = 1, max = 100) => {
  const a = new Array(n).fill(0).map(() => Math.floor(Math.random() * (max - min + 1)) + min);
  return a;
};
export const randomSortedArray = (n = 30, min = 1, max = 100) => {
  const a = randomArray(n, min, max).sort((x, y) => x - y);
  return a;
};

