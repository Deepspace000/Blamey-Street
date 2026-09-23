import { THEMES, type Theme } from './palette.ts'

/**
 * One room of the complex. `col` and `row` place it on the map: the room at
 * column c sits between elevator shafts c and c+1.
 *
 * Map key (see layout.ts for the full rules):
 *   floor lines   = floor   L lift start   : lift shaft   D door   # wall
 *   object lines  d desk  c computer  b bookshelf  p plant  l lamp  a armchair
 *                 f filing cabinet  v vending machine  s sofa
 *                 t security terminal  m mainframe
 *                 R patrol robot  Z zapper robot  H hunter robot  O orb
 */
export interface RoomSpec {
  id: string
  name: string
  col: number
  row: number
  theme: Theme
  map: readonly string[]
}

export const ROOMS: readonly RoomSpec[] = [
  {
    id: 'A',
    name: 'Lobby',
    col: 0,
    row: 0,
    theme: THEMES.blue,
    map: [
      '#    l    d                         p  #',
      'D========================   ===:::=====#',
      '#     b           R                a   #',
      '#  ============================:::=====#',
      '#  f                s                  #',
      '#============   ===============:::=====#',
      '#         c             t              #',
      '#==============================LLL=====D',
    ],
  },
  {
    id: 'B',
    name: 'Archive',
    col: 0,
    row: 1,
    theme: THEMES.purple,
    map: [
      '#       v                        c     #',
      '#    ======================:::=========D',
      '#     d             R             l    #',
      '#===========:::============LLL=========#',
      '#                         b         p  #',
      '#===========:::=====   ================#',
      '#   f                         Z        #',
      'D===========LLL========================#',
    ],
  },
  {
    id: 'C',
    name: 'Laboratory',
    col: 0,
    row: 2,
    theme: THEMES.green,
    map: [
      '#       b     d             l          #',
      '#    ================:::===========    #',
      '#    p          R         f            #',
      'D========   =========:::======   ======D',
      '#   c       H                     s    #',
      '#========   =========LLL======   ======#',
      '#     a           t       Z            #',
      '#========   =========:::======   ======#',
    ],
  },
  {
    id: 'D',
    name: 'Office',
    col: 1,
    row: 0,
    theme: THEMES.orange,
    map: [
      '#             b   O   v            c   #',
      '#         ====================:::======#',
      '#         d                l           #',
      '#=====:::============    =====:::======D',
      '#           f       Z               p  #',
      '#=====:::=====================LLL======#',
      '#             s           R            #',
      'D=====LLL==============================#',
    ],
  },
  {
    id: 'E',
    name: 'Storage',
    col: 1,
    row: 2,
    theme: THEMES.grey,
    map: [
      '#  l   d            f                  #',
      'D==============   =========:::=========#',
      '#         b       R             p      #',
      '#   =======================:::======   #',
      '#    v        s                   Z    #',
      '#==========================LLL=========D',
      '#   c       H       t            a     #',
      '#==========================:::=========#',
    ],
  },
  {
    id: 'F',
    name: 'Lounge',
    col: 2,
    row: 1,
    theme: THEMES.red,
    map: [
      '#    b      c       a             v    #',
      '#==========================   :::======D',
      '#             d       H             l  #',
      '#========:::==================LLL======#',
      '#   p             s           Z        #',
      'D========LLL===========================#',
      '#  f                R         t        #',
      '#========:::===========================#',
    ],
  },
  {
    id: 'G',
    name: 'Server room',
    col: 2,
    row: 2,
    theme: THEMES.cyan,
    map: [
      '#           l       d         b    O   #',
      'D=====:::==============================#',
      '#             c     R         v        #',
      '#=====:::================   ======     #',
      '#          f            Z           p  #',
      '#=====LLL=====================:::======#',
      '#   s         t       H                #',
      '#=============================LLL======D',
    ],
  },
  {
    id: 'X',
    name: 'Control room',
    col: 3,
    row: 2,
    theme: THEMES.control,
    map: [
      '#                                      #',
      '#         ====================         #',
      '#                                      #',
      '#                                      #',
      '#                                      #',
      '#   ========                ========   #',
      '#                         Z     m      #',
      'D======================================#',
    ],
  },
]
