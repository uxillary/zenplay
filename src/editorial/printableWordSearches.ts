import type { WordSearchPuzzle } from '../games/wordSearch/model/types.ts'

// Original fixed print editions, generated with separate variant-31 seeds.
export const printableWordSearches: readonly WordSearchPuzzle[] = [
  {
    id: 'garden-31', theme: 'Garden',
    grid: ["KVEOXABP","FSSARGGK","ZREWOLFG","SPADENAR","HTMQVRUR","MSEEDIHO","RINEYSVS","OLNFCJUE"].map(row => row.split('')),
    words: [
      {"word":"FLOWER","cells":[{"row":2,"column":6},{"row":2,"column":5},{"row":2,"column":4},{"row":2,"column":3},{"row":2,"column":2},{"row":2,"column":1}]},
      {"word":"GARDEN","cells":[{"row":2,"column":7},{"row":3,"column":6},{"row":4,"column":5},{"row":5,"column":4},{"row":6,"column":3},{"row":7,"column":2}]},
      {"word":"GRASS","cells":[{"row":1,"column":5},{"row":1,"column":4},{"row":1,"column":3},{"row":1,"column":2},{"row":1,"column":1}]},
      {"word":"SPADE","cells":[{"row":3,"column":0},{"row":3,"column":1},{"row":3,"column":2},{"row":3,"column":3},{"row":3,"column":4}]},
      {"word":"ROSE","cells":[{"row":4,"column":7},{"row":5,"column":7},{"row":6,"column":7},{"row":7,"column":7}]},
      {"word":"SEED","cells":[{"row":5,"column":1},{"row":5,"column":2},{"row":5,"column":3},{"row":5,"column":4}]},
    ],
  },
  {
    id: 'animals-31', theme: 'Animals',
    grid: ["BAOSESON","PCTSVIFF","FZUUPJPL","GOHORSEK","MSRABBIT","ZNBKCUDS","UMREGITJ","PSHEEPNI"].map(row => row.split('')),
    words: [
      {"word":"RABBIT","cells":[{"row":4,"column":2},{"row":4,"column":3},{"row":4,"column":4},{"row":4,"column":5},{"row":4,"column":6},{"row":4,"column":7}]},
      {"word":"HORSE","cells":[{"row":3,"column":2},{"row":3,"column":3},{"row":3,"column":4},{"row":3,"column":5},{"row":3,"column":6}]},
      {"word":"MOUSE","cells":[{"row":4,"column":0},{"row":3,"column":1},{"row":2,"column":2},{"row":1,"column":3},{"row":0,"column":4}]},
      {"word":"SHEEP","cells":[{"row":7,"column":1},{"row":7,"column":2},{"row":7,"column":3},{"row":7,"column":4},{"row":7,"column":5}]},
      {"word":"TIGER","cells":[{"row":6,"column":6},{"row":6,"column":5},{"row":6,"column":4},{"row":6,"column":3},{"row":6,"column":2}]},
      {"word":"DUCK","cells":[{"row":5,"column":6},{"row":5,"column":5},{"row":5,"column":4},{"row":5,"column":3}]},
    ],
  },
]
