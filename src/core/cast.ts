// The people the town is told through. They are ordinary residents with fixed
// numbers: the population generator seats them first, then everyone else.
// Pure data. Everything here is invented.
import type { SpotId } from './places.ts';

export type Pid = number;
export type Pronoun = 'she' | 'he' | 'they';
/** What a pair of hands is qualified to do at the works or in town. */
export type Skill = 'airframe' | 'engine' | 'electrical' | 'inspect' | 'machine' | 'paint' | 'stores' | 'boat' | 'drive' | 'teach' | 'care' | 'cook' | 'trade' | 'office' | 'music' | 'farm' | 'build';

/** Clothes and body, as data. The model shop turns this into a figure. */
export interface Look {
  /** Metres, fully grown. Children are scaled by age. */
  h: number;
  /** 0 slight .. 1 broad */
  build: number;
  skin: number; hair: number;
  style: 'crop' | 'short' | 'curls' | 'bob' | 'long' | 'braid' | 'bun' | 'puffs' | 'locs' | 'bald' | 'thin';
  top: 'shirt' | 'tee' | 'coverall' | 'jumper' | 'cardigan' | 'jacket' | 'peacoat' | 'dress' | 'apron' | 'vest' | 'raincoat' | 'nightshirt';
  topC: number;
  /** Shirt or lining showing under the top. */
  underC?: number;
  legs: 'trousers' | 'jeans' | 'skirt' | 'shorts' | 'coverall' | 'pyjamas'; legsC: number;
  feet: 'boots' | 'shoes' | 'trainers' | 'wellies' | 'barefoot' | 'socks'; feetC: number;
  hat?: 'cap' | 'beanie' | 'sunhat' | 'bandana' | 'driver'; hatC?: number;
  glasses?: boolean; beard?: 'stubble' | 'full' | 'moustache' | 'goatee'; scarfC?: number; bag?: 'satchel' | 'tool' | 'tote' | 'case'; earrings?: boolean;
}
export interface Principal {
  id: Pid; key: string; first: string; last: string; pron: Pronoun;
  /** Age on the first evening. */
  age: number;
  /** People with the same number share a home. */
  house: number;
  home: SpotId;
  work?: { firm: Firm; role: string; spot: SpotId; start: number; end: number };
  skills: Skill[];
  /** 0..9 each: patience, pride, warmth, caution, curiosity. */
  temper: [number, number, number, number, number];
  car?: boolean;
  look: Look;
}
export type Firm = 'works' | 'crossing' | 'buses' | 'parcels' | 'bait' | 'grocer' | 'hall' | 'school' | 'clinic' | 'repair' | 'club' | 'kitchen' | 'scrap' | 'astley' | 'crab' | 'county';

const who = (id: Pid, key: string, first: string, last: string, pron: Pronoun, age: number, house: number, home: SpotId, skills: Skill[], temper: Principal['temper'], look: Look, work?: Principal['work'], car = false): Principal => ({ id, key, first, last, pron, age, house, home, skills, temper, look, ...(work ? { work } : {}), ...(car ? { car } : {}) });
const day = (firm: Firm, role: string, spot: SpotId, start: number, end: number) => ({ firm, role, spot, start, end });

/** The noon ferry reaches town at 12:29 and leaves again at 12:35. Bram takes the launch at two. */
export const FERRY_CHANGE = 12 * 60 + 30, FERRY_OFF = 19 * 60 + 50, LAUNCH_CHANGE = 14 * 60, LAUNCH_OFF = 23 * 60;

export const CAST: readonly Principal[] = [
  who(1, 'nell', 'Nell', 'Tarrant', 'she', 52, 1, 'riseFoot', ['boat', 'engine'], [6, 6, 8, 5, 6],
    { h: 1.66, build: .58, skin: 0xb98463, hair: 0x8c8680, style: 'bun', top: 'peacoat', topC: 0x27384c, underC: 0xd9cdb2, legs: 'trousers', legsC: 0x3a3b40, feet: 'boots', feetC: 0x2f241d, hat: 'cap', hatC: 0x22303f }, day('crossing', 'pilot', 'wheelhouse', FERRY_CHANGE, FERRY_OFF)),
  who(2, 'ari', 'Ari', 'Tarrant', 'he', 19, 1, 'riseFoot', ['electrical'], [4, 5, 6, 3, 9],
    { h: 1.78, build: .28, skin: 0xb07c5b, hair: 0x2a1d17, style: 'curls', top: 'jacket', topC: 0x8a5a2e, underC: 0xd8d2c4, legs: 'jeans', legsC: 0x34465e, feet: 'trainers', feetC: 0xcfc8ba, glasses: true, bag: 'satchel' }, day('parcels', 'night sorter', 'station', 1140, 1620)),
  who(3, 'kit', 'Kit', 'Hallow', 'he', 34, 2, 'wrenRoom', ['airframe', 'machine'], [6, 4, 9, 4, 7],
    { h: 1.75, build: .52, skin: 0xd6a583, hair: 0x5a3a26, style: 'short', top: 'coverall', topC: 0x556a72, underC: 0xe2d8c3, legs: 'coverall', legsC: 0x556a72, feet: 'boots', feetC: 0x3b2c22, beard: 'stubble' }, day('works', 'airframe mechanic', 'bayFour', 540, 1080)),
  who(4, 'wren', 'Wren', 'Hallow', 'she', 6, 2, 'wrenRoom', [], [4, 6, 8, 2, 9],
    { h: 1.68, build: .34, skin: 0xd9aa88, hair: 0x6a452c, style: 'bob', top: 'nightshirt', topC: 0xd9c48c, legs: 'pyjamas', legsC: 0x7f9fb0, feet: 'socks', feetC: 0xb4553f }),
  who(5, 'ines', 'Ines', 'Hallow', 'she', 33, 2, 'wrenRoom', ['trade', 'care'], [5, 5, 7, 5, 5],
    { h: 1.63, build: .42, skin: 0xc4936e, hair: 0x231a17, style: 'braid', top: 'cardigan', topC: 0x7d8c6f, underC: 0xe6dcc6, legs: 'jeans', legsC: 0x3d4c63, feet: 'shoes', feetC: 0x5b4033, earrings: true }, day('bait', 'shopkeeper', 'bait', 360, 840)),
  who(6, 'odie', 'Odie', 'Hallow', 'he', 9, 2, 'wrenRoom', [], [5, 4, 6, 4, 7],
    { h: 1.74, build: .4, skin: 0xd2a07c, hair: 0x4c3222, style: 'crop', top: 'tee', topC: 0x3d6a6a, legs: 'shorts', legsC: 0x6b6250, feet: 'trainers', feetC: 0x8b8b86 }),
  who(7, 'tam', 'Tam', 'Hallow', 'she', 3, 2, 'wrenRoom', [], [2, 6, 8, 1, 9],
    { h: 1.61, build: .4, skin: 0xdbae8c, hair: 0x7a5233, style: 'puffs', top: 'nightshirt', topC: 0xb06a5c, legs: 'pyjamas', legsC: 0xd8cfb6, feet: 'barefoot', feetC: 0xdbae8c }),
  who(8, 'jo', 'Jo', 'Amadi', 'she', 36, 3, 'frontNorth', ['electrical', 'teach'], [8, 4, 7, 3, 9],
    { h: 1.72, build: .4, skin: 0x6f4630, hair: 0x1d1613, style: 'locs', top: 'jacket', topC: 0xb9862e, underC: 0x37598c, legs: 'trousers', legsC: 0x4b4f55, feet: 'boots', feetC: 0x33281f, bag: 'tool' }, day('works', 'electrician', 'floor', 540, 1080)),
  who(9, 'ruth', 'Ruth', 'Baptiste', 'she', 41, 4, 'workshopRow', ['drive'], [5, 6, 7, 6, 4],
    { h: 1.7, build: .74, skin: 0x7d5038, hair: 0x201815, style: 'crop', top: 'jacket', topC: 0x3b4f63, underC: 0xdad3c2, legs: 'trousers', legsC: 0x2f3338, feet: 'shoes', feetC: 0x25211f, hat: 'driver', hatC: 0x31414f, earrings: true }, day('buses', 'driver', 'bus', 780, 1230), true),
  who(10, 'gus', 'Gus', 'Marrow', 'she', 71, 5, 'gusPorch', ['airframe', 'inspect', 'office', 'music'], [5, 8, 6, 6, 6],
    { h: 1.6, build: .44, skin: 0xcf9f80, hair: 0xd9d5cc, style: 'short', top: 'cardigan', topC: 0x7a2f24, underC: 0xd8d0bd, legs: 'trousers', legsC: 0x55524c, feet: 'boots', feetC: 0x3d2d22, glasses: true }, day('works', 'co-owner', 'office', 450, 1080)),
  who(11, 'linus', 'Linus', 'Vane', 'he', 66, 6, 'riseTop', ['office', 'trade'], [7, 7, 5, 8, 4],
    { h: 1.83, build: .36, skin: 0xe0b597, hair: 0xbdb9b2, style: 'thin', top: 'vest', topC: 0x4a5550, underC: 0xe8e1d2, legs: 'trousers', legsC: 0x5b5348, feet: 'shoes', feetC: 0x3f2d20, glasses: true, beard: 'moustache' }, day('works', 'co-owner', 'office', 510, 1050), true),
  who(12, 'dell', 'Dell', 'Quarles', 'he', 24, 7, 'dellPorch', ['stores', 'airframe', 'music'], [3, 6, 7, 3, 7],
    { h: 1.8, build: .46, skin: 0x8a5a3e, hair: 0x18120f, style: 'short', top: 'vest', topC: 0x3d6a6a, underC: 0xc9b48a, legs: 'jeans', legsC: 0x2f3a4a, feet: 'boots', feetC: 0x46331f, hat: 'beanie', hatC: 0xb9862e }, day('works', 'stores hand', 'floor', 510, 1060)),
  who(13, 'pim', 'Pim', 'Roe', 'she', 8, 8, 'frontSouth', [], [7, 3, 6, 8, 9],
    { h: 1.65, build: .3, skin: 0xa9744f, hair: 0x2b1d15, style: 'long', top: 'jumper', topC: 0x4d6238, legs: 'skirt', legsC: 0x6d5a72, feet: 'wellies', feetC: 0xb9862e }),
  who(14, 'hollis', 'Hollis', 'Crane', 'he', 49, 9, 'riseMid', ['airframe', 'inspect'], [3, 8, 4, 8, 3],
    { h: 1.77, build: .82, skin: 0xc68f6d, hair: 0x4c4038, style: 'crop', top: 'shirt', topC: 0x8d9aa0, underC: 0xffffff, legs: 'trousers', legsC: 0x3b3a36, feet: 'boots', feetC: 0x2e2620, beard: 'moustache' }, day('works', 'foreman', 'floor', 450, 1080), true),
  who(15, 'tolly', 'Tolly', 'Beck', 'he', 19, 10, 'frontNorth', ['boat'], [6, 3, 8, 3, 6],
    { h: 1.72, build: .5, skin: 0xe2b092, hair: 0xb4552d, style: 'curls', top: 'jumper', topC: 0x24464a, legs: 'trousers', legsC: 0x3a3a3c, feet: 'wellies', feetC: 0x2b3a34, hat: 'beanie', hatC: 0x7a2f24 }, day('crossing', 'deckhand', 'ferry', FERRY_CHANGE, FERRY_OFF)),
  who(16, 'mabel', 'Mabel', 'Ostrow', 'she', 58, 11, 'grocer', ['trade'], [6, 5, 7, 6, 5],
    { h: 1.58, build: .7, skin: 0xe1b79b, hair: 0x9b8f86, style: 'curls', top: 'apron', topC: 0xd8cfb6, underC: 0xb06a5c, legs: 'skirt', legsC: 0x515a63, feet: 'shoes', feetC: 0x4a3527 }, day('grocer', 'owner', 'grocer', 420, 1140)),
  who(17, 'finch', 'Finch', 'Alder', 'he', 63, 12, 'hall', ['build', 'music'], [9, 3, 7, 5, 6],
    { h: 1.74, build: .3, skin: 0x5e3b29, hair: 0xa39d95, style: 'crop', top: 'cardigan', topC: 0x6d5a72, underC: 0xe4dcc9, legs: 'trousers', legsC: 0x4a4640, feet: 'shoes', feetC: 0x2f2721, glasses: true, beard: 'full' }, day('hall', 'caretaker', 'hall', 600, 1290)),
  who(18, 'teo', 'Teo', 'Lisk', 'he', 44, 13, 'frontSouth', ['build'], [7, 4, 8, 5, 4],
    { h: 1.73, build: .6, skin: 0xb8835f, hair: 0x35281f, style: 'short', top: 'raincoat', topC: 0x7f7a5a, underC: 0xcfc5ae, legs: 'trousers', legsC: 0x45423c, feet: 'boots', feetC: 0x33271f, beard: 'full' }),
  who(19, 'imogen', 'Imogen', 'Vale', 'she', 68, 14, 'riseMid', ['care'], [4, 7, 5, 7, 4],
    { h: 1.62, build: .48, skin: 0xe3bca3, hair: 0xe4e0d8, style: 'bob', top: 'raincoat', topC: 0x6d5a72, underC: 0xd8cfb6, legs: 'skirt', legsC: 0x47414f, feet: 'shoes', feetC: 0x2b2322, scarfC: 0xb9862e, bag: 'tote' }),
  who(20, 'cass', 'Cass', 'Wylie', 'they', 23, 15, 'workshopRow', ['trade', 'music'], [3, 5, 6, 2, 8],
    { h: 1.69, build: .3, skin: 0xd9a988, hair: 0x3b2a4a, style: 'crop', top: 'jacket', topC: 0x2b2422, underC: 0xb4553f, legs: 'jeans', legsC: 0x26282d, feet: 'boots', feetC: 0x1f1c1b, earrings: true }),
  who(21, 'mags', 'Mags', 'Toll', 'she', 55, 16, 'marshRow', ['cook'], [5, 6, 9, 4, 5],
    { h: 1.6, build: .86, skin: 0x8f5f42, hair: 0x2a1f1a, style: 'bun', top: 'apron', topC: 0xe2dac6, underC: 0x7a2f24, legs: 'trousers', legsC: 0x3e3b3a, feet: 'shoes', feetC: 0x2c2522, hat: 'bandana', hatC: 0xb9862e }, day('kitchen', 'cook', 'kitchen', 480, 1020)),
  who(22, 'osric', 'Osric', 'Penn', 'he', 17, 17, 'marshRow', ['music'], [6, 2, 6, 7, 6],
    { h: 1.86, build: .24, skin: 0xe4bb9e, hair: 0xa67c43, style: 'short', top: 'jumper', topC: 0x7a2f24, legs: 'trousers', legsC: 0x51545a, feet: 'trainers', feetC: 0xb7b0a2, bag: 'case' }),
  who(23, 'lottie', 'Lottie', 'Grae', 'she', 30, 18, 'frontNorth', ['care'], [7, 4, 8, 5, 5],
    { h: 1.68, build: .5, skin: 0x6a4331, hair: 0x1a1412, style: 'bun', top: 'cardigan', topC: 0x37598c, underC: 0xdfe3e0, legs: 'trousers', legsC: 0x7f9fb0, feet: 'trainers', feetC: 0xe2ddd2 }, day('clinic', 'night nurse', 'station', 1140, 1620)),
  who(24, 'emmett', 'Emmett', 'Sayle', 'he', 78, 19, 'marshRow', [], [8, 3, 8, 3, 7],
    { h: 1.7, build: .34, skin: 0x553524, hair: 0xd2cec6, style: 'thin', top: 'peacoat', topC: 0x4b4237, underC: 0xb9862e, legs: 'trousers', legsC: 0x4f4b44, feet: 'shoes', feetC: 0x3a2b20, hat: 'cap', hatC: 0x5b5348 }),
  who(25, 'priya', 'Priya', 'Voss', 'she', 28, 20, 'station', ['office'], [6, 5, 5, 7, 6],
    { h: 1.64, build: .32, skin: 0xa06f4d, hair: 0x1c1513, style: 'long', top: 'raincoat', topC: 0x31414f, underC: 0xdad3c2, legs: 'trousers', legsC: 0x3b3d42, feet: 'shoes', feetC: 0x241e1c, bag: 'satchel', glasses: true }, day('county', 'route officer', 'station', 540, 1020)),
  who(26, 'thea', 'Thea', 'Marrow', 'she', 44, 21, 'station', ['teach'], [4, 7, 6, 5, 6],
    { h: 1.67, build: .4, skin: 0xd3a484, hair: 0x7b6654, style: 'bob', top: 'jacket', topC: 0x6d5a72, underC: 0xe4dcc9, legs: 'trousers', legsC: 0x3f4147, feet: 'shoes', feetC: 0x2f2724 }, undefined, true),
  who(27, 'hob', 'Hob', 'Tackett', 'he', 60, 22, 'workshopRow', ['trade', 'machine'], [5, 4, 5, 4, 8],
    { h: 1.69, build: .78, skin: 0xd09a78, hair: 0x6e645b, style: 'bald', top: 'vest', topC: 0x5b4434, underC: 0x8f8c84, legs: 'jeans', legsC: 0x3b4553, feet: 'boots', feetC: 0x2e231b, beard: 'full' }, day('scrap', 'scrap dealer', 'scrap', 480, 1020), true),
  who(28, 'ferris', 'Ferris', 'Noon', 'he', 57, 23, 'frontSouth', ['stores'], [9, 3, 6, 7, 5],
    { h: 1.81, build: .56, skin: 0x4e3123, hair: 0x54504b, style: 'crop', top: 'jacket', topC: 0x1c2c40, underC: 0x8d9aa0, legs: 'trousers', legsC: 0x24282f, feet: 'boots', feetC: 0x1d1a19, hat: 'beanie', hatC: 0x1c2c40 }, day('works', 'night watch', 'gate', 1080, 1800)),
  who(29, 'loretta', 'Loretta', 'Quarles', 'she', 50, 7, 'dellPorch', ['care', 'cook'], [6, 7, 7, 6, 4],
    { h: 1.65, build: .6, skin: 0x7c5139, hair: 0x2b211d, style: 'curls', top: 'dress', topC: 0xb06a5c, legs: 'skirt', legsC: 0xb06a5c, feet: 'shoes', feetC: 0x4a3328, earrings: true }, day('clinic', 'orderly', 'station', 420, 900)),
  who(30, 'june', 'June', 'Sable', 'she', 25, 24, 'frontSouth', ['music', 'cook'], [4, 6, 8, 3, 8],
    { h: 1.71, build: .44, skin: 0xbf8a66, hair: 0x7a2f24, style: 'long', top: 'dress', topC: 0x24464a, legs: 'skirt', legsC: 0x24464a, feet: 'boots', feetC: 0x2b2422, earrings: true }, day('grocer', 'baker', 'grocer', 300, 780)),
  who(31, 'harlan', 'Harlan', 'Roe', 'he', 39, 8, 'frontSouth', ['boat'], [5, 5, 6, 6, 3],
    { h: 1.79, build: .7, skin: 0x9c6a48, hair: 0x2c211b, style: 'crop', top: 'jumper', topC: 0xcbbd9c, legs: 'trousers', legsC: 0x4a5a44, feet: 'wellies', feetC: 0xb9862e, beard: 'full' }, day('crab', 'crabber', 'fishTables', 270, 780)),
  who(32, 'nessa', 'Nessa', 'Roe', 'she', 37, 8, 'frontSouth', ['teach'], [6, 5, 7, 5, 6],
    { h: 1.62, build: .46, skin: 0xb58059, hair: 0x33231a, style: 'braid', top: 'jumper', topC: 0x7f9fb0, legs: 'skirt', legsC: 0x4a4640, feet: 'shoes', feetC: 0x3b2c22 }, day('school', 'teacher', 'school', 470, 930)),
  who(33, 'corvin', 'Corvin', 'Astley', 'he', 52, 25, 'riseTop', ['trade', 'office'], [6, 7, 5, 6, 5],
    { h: 1.82, build: .5, skin: 0xd9ad8f, hair: 0x6a625a, style: 'short', top: 'jacket', topC: 0x5d6a55, underC: 0xe9e3d6, legs: 'trousers', legsC: 0x6b6250, feet: 'shoes', feetC: 0x5a3a24 }, day('astley', 'landlord', 'frontNorth', 540, 1020), true),
  who(34, 'dot', 'Dot', 'Perrin', 'she', 61, 26, 'frontNorth', ['office'], [7, 5, 6, 7, 5],
    { h: 1.57, build: .54, skin: 0xe0b396, hair: 0xc9c2b8, style: 'bun', top: 'cardigan', topC: 0x3d6a6a, underC: 0xe8e1d2, legs: 'skirt', legsC: 0x515a63, feet: 'shoes', feetC: 0x3a2f2a, glasses: true }, day('school', 'secretary', 'school', 450, 960)),
  who(35, 'emeline', 'Emeline', 'Cho', 'she', 47, 27, 'pump', ['build', 'farm'], [5, 6, 5, 7, 6],
    { h: 1.6, build: .4, skin: 0xd8b08c, hair: 0x1f1b1a, style: 'short', top: 'shirt', topC: 0x8f7a4e, underC: 0xe4dcc9, legs: 'trousers', legsC: 0x4a5a44, feet: 'wellies', feetC: 0x3a4a42, hat: 'sunhat', hatC: 0xcbbd9c }),
  who(36, 'walt', 'Walt', 'Dray', 'he', 59, 28, 'pump', ['machine', 'farm'], [4, 7, 5, 4, 4],
    { h: 1.76, build: .66, skin: 0xc79273, hair: 0x7f776e, style: 'thin', top: 'coverall', topC: 0x6b6250, underC: 0x7a2f24, legs: 'coverall', legsC: 0x6b6250, feet: 'boots', feetC: 0x33271f, hat: 'cap', hatC: 0x7a2f24 }),
  who(37, 'bram', 'Bram', 'Tull', 'he', 62, 29, 'frontNorth', ['boat', 'engine'], [8, 4, 6, 5, 5],
    { h: 1.71, build: .62, skin: 0xb27d5e, hair: 0x8d857b, style: 'crop', top: 'raincoat', topC: 0xb9862e, underC: 0x31414f, legs: 'trousers', legsC: 0x31414f, feet: 'wellies', feetC: 0x24302a, beard: 'full', hat: 'cap', hatC: 0x31414f }, day('crossing', 'launchman', 'launch', LAUNCH_CHANGE, LAUNCH_OFF)),
  who(38, 'bix', 'Bix', 'Amara', 'he', 27, 24, 'frontSouth', ['music', 'build'], [6, 4, 7, 4, 7],
    { h: 1.88, build: .54, skin: 0x5a3829, hair: 0x17110f, style: 'locs', top: 'shirt', topC: 0xb9862e, underC: 0xe2d8c3, legs: 'trousers', legsC: 0x37332f, feet: 'shoes', feetC: 0x3f2d20 }, day('repair', 'repairer', 'repair', 600, 1080)),
];
/** People who only turn up later, in scenes written for them. The generator never uses these numbers. */
export const LATER: readonly Principal[] = [
  who(39, 'etta', 'Etta', 'Lisk', 'she', -1, 39, 'frontSouth', ['airframe'], [4, 3, 7, 3, 9],
    { h: 1.6, build: .3, skin: 0xb8835f, hair: 0x2a201b, style: 'puffs', top: 'coverall', topC: 0x8f7a4e, underC: 0xd8d2c4, legs: 'coverall', legsC: 0x8f7a4e, feet: 'boots', feetC: 0x33281f, glasses: true }),
  who(40, 'ivo', 'Ivo', 'Lisk', 'he', 38, 40, 'station', ['build'], [6, 3, 7, 3, 8],
    { h: 1.79, build: .44, skin: 0xb8835f, hair: 0x35281f, style: 'curls', top: 'jacket', topC: 0x4a5a44, underC: 0xe2d8c3, legs: 'jeans', legsC: 0x3a4456, feet: 'boots', feetC: 0x33271f, beard: 'stubble' }),
];
/** First number free for people the generator makes up. */
export const FIRST_RESIDENT: Pid = 64;
export type CastKey = (typeof CAST)[number]['key'];
const ALL = [...CAST, ...LATER], byKey = new Map(ALL.map(p => [p.key, p])), byId = new Map(ALL.map(p => [p.id, p]));
export const castId = (key: string): Pid => { const p = byKey.get(key); if (!p) throw new Error('Nobody here called ' + key); return p.id; };
export const principal = (id: Pid): Principal | undefined => byId.get(id);

/** Who belongs to whom on the first evening. Everything else is found out by living here. */
export const KIN: readonly { kind: 'parent' | 'partner' | 'sibling' | 'friend' | 'colleague' | 'rival'; a: string; b: string }[] = [
  { kind: 'parent', a: 'nell', b: 'ari' }, { kind: 'partner', a: 'kit', b: 'ines' }, { kind: 'parent', a: 'kit', b: 'wren' }, { kind: 'parent', a: 'ines', b: 'wren' }, { kind: 'parent', a: 'kit', b: 'odie' }, { kind: 'parent', a: 'ines', b: 'odie' }, { kind: 'parent', a: 'kit', b: 'tam' }, { kind: 'parent', a: 'ines', b: 'tam' },
  { kind: 'sibling', a: 'wren', b: 'odie' }, { kind: 'sibling', a: 'wren', b: 'tam' }, { kind: 'parent', a: 'gus', b: 'thea' }, { kind: 'parent', a: 'loretta', b: 'dell' }, { kind: 'parent', a: 'harlan', b: 'pim' }, { kind: 'parent', a: 'nessa', b: 'pim' }, { kind: 'partner', a: 'harlan', b: 'nessa' },
  { kind: 'friend', a: 'kit', b: 'jo' }, { kind: 'friend', a: 'kit', b: 'ruth' }, { kind: 'friend', a: 'nell', b: 'ruth' }, { kind: 'friend', a: 'jo', b: 'ari' }, { kind: 'friend', a: 'gus', b: 'finch' }, { kind: 'friend', a: 'dell', b: 'june' }, { kind: 'friend', a: 'dell', b: 'bix' }, { kind: 'partner', a: 'june', b: 'bix' }, { kind: 'friend', a: 'emmett', b: 'nell' },
  { kind: 'colleague', a: 'gus', b: 'linus' }, { kind: 'colleague', a: 'gus', b: 'hollis' }, { kind: 'colleague', a: 'kit', b: 'hollis' }, { kind: 'colleague', a: 'dell', b: 'kit' }, { kind: 'colleague', a: 'nell', b: 'tolly' }, { kind: 'colleague', a: 'nell', b: 'bram' }, { kind: 'colleague', a: 'jo', b: 'kit' }, { kind: 'colleague', a: 'ferris', b: 'gus' },
  { kind: 'rival', a: 'dell', b: 'linus' }, { kind: 'rival', a: 'emeline', b: 'walt' }, { kind: 'rival', a: 'corvin', b: 'gus' },
];
