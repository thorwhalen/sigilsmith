/**
 * The word -> emoji table of `emoji@2`: hand-picked everyday words, nouns and verbs ("water",
 * "walk", "log", "pay"), the sense an app's labels use. It is small on purpose: the starter
 * budget lets any one generator fit beside the kernel (about 2.8 kB gzip). A table widened from
 * the Unicode CLDR annotations measured 11.3 kB gzip, so it does not belong in a core generator.
 *
 * Frozen with `emoji@2`: never change an entry; a change is `emoji@3`.
 */
/** Everyday nouns and verbs, one emoji each (singular; plurals are stemmed before the lookup). */
export const CORE: Record<string, string> = {
  // nature and weather
  water: '💧', ocean: '🌊', sea: '🌊', wave: '🌊', beach: '🏖️', sun: '☀️', sunny: '☀️', summer: '☀️', moon: '🌙', night: '🌙', star: '⭐',
  fire: '🔥', rain: '🌧️', snow: '❄️', winter: '❄️', storm: '⛈️', wind: '💨', cloud: '☁️', weather: '🌤️', tree: '🌳', forest: '🌲',
  flower: '🌸', rose: '🌹', leaf: '🍃', plant: '🪴', garden: '🌱', grass: '🌿', mountain: '⛰️', earth: '🌍', world: '🌍', hike: '🥾',
  // places and things
  city: '🏙️', road: '🛣️', home: '🏠', house: '🏠', school: '🏫', office: '🏢', hospital: '🏥', bank: '🏦', store: '🏪', shop: '🛍️',
  door: '🚪', bed: '🛏️', bath: '🛁', shower: '🚿', toilet: '🚽', laundry: '🧺', trash: '🗑️', garbage: '🗑️', tool: '🧰', key: '🔑', lock: '🔒',
  // travel
  car: '🚗', drive: '🚗', train: '🚆', bus: '🚌', bike: '🚲', bicycle: '🚲', plane: '✈️', flight: '✈️', ship: '🚢', boat: '⛵', rocket: '🚀', space: '🚀',
  travel: '🧳', trip: '🧳', map: '🗺️', walk: '🚶', walking: '🚶', run: '🏃', running: '🏃', swim: '🏊', 
  // people, body, health
  love: '❤️', heart: '❤️', sleep: '😴', nap: '😴', rest: '😴', dream: '💭', think: '🤔', idea: '💡', smile: '😊', happy: '😊', sad: '😢',
  gym: '🏋️', workout: '🏋️', exercise: '🏋️', yoga: '🧘', meditate: '🧘', meditation: '🧘', stretch: '🧘', health: '🩺', doctor: '🩺', medicine: '💊', pill: '💊', vitamin: '💊',
  teeth: '🦷', brush: '🪥', 
  // food and drink
  food: '🍽️', eat: '🍽️', meal: '🍽️', lunch: '🥪', dinner: '🍽️', breakfast: '🥣', snack: '🍿', cook: '🍳', cooking: '🍳', recipe: '🍳', coffee: '☕', tea: '🍵',
  drink: '🥤', beer: '🍺', wine: '🍷', pizza: '🍕', cake: '🎂', birthday: '🎂', apple: '🍎', fruit: '🍎', 
  // work, money, tech
  work: '💼', job: '💼', meeting: '🤝', call: '📞', phone: '📱', email: '✉️', mail: '✉️', message: '💬', chat: '💬', text: '💬', note: '📝', 
  write: '✍️', read: '📖', reading: '📖', book: '📖', story: '📖', study: '📚', learn: '📚', homework: '📚', exam: '📝', test: '🧪', news: '📰',
  code: '💻', computer: '💻', laptop: '💻', bug: '🐛', data: '📊', chart: '📈', report: '📊', plan: '🗓️', calendar: '📅', schedule: '📅', date: '📅', deadline: '⏰',
  money: '💰', pay: '💳', payment: '💳', bill: '🧾', invoice: '🧾', budget: '💰', buy: '🛒', order: '📦', package: '📦', delivery: '📦', gift: '🎁', 
  time: '⏳', timer: '⏲️', clock: '⏰', alarm: '⏰', reminder: '🔔', alert: '🔔', bell: '🔔', task: '✅', todo: '✅', done: '✅', check: '✅', goal: '🎯', target: '🎯',
  search: '🔍', find: '🔍', settings: '⚙️', setting: '⚙️', config: '⚙️', clean: '🧹', cleaning: '🧹', sweep: '🧹', fix: '🔧', repair: '🔧', build: '🔨', paint: '🎨', draw: '✏️',
  log: '📝', journal: '📔', track: '📈', tracker: '📈', habit: '🔁', routine: '🔁', repeat: '🔁',
  // media, play
  music: '🎵', song: '🎵', sing: '🎤', guitar: '🎸', piano: '🎹', drum: '🥁', mic: '🎤', dance: '💃', party: '🎉', movie: '🎬', film: '🎬', video: '📹',
  camera: '📷', photo: '📷', picture: '🖼️', game: '🎮', play: '🎮', sport: '⚽', football: '🏈', soccer: '⚽', basketball: '🏀', tennis: '🎾', win: '🏆', trophy: '🏆',
  // animals
  cat: '🐱', dog: '🐶', pet: '🐾', bird: '🐦', fish: '🐟', horse: '🐴', bear: '🐻', fox: '🦊', owl: '🦉', bee: '🐝', butterfly: '🦋',
  // misc
  magic: '✨', light: '💡', blue: '🔵', red: '🔴', green: '🟢', family: '👪', friend: '🧑‍🤝‍🧑', kid: '🧒', baby: '👶',
  battery: '🔋', kitchen: '🍳', shopping: '🛒', groceries: '🛒', grocery: '🛒', wash: '🧼', soap: '🧼', 
};

/** Words that carry no picture: skipped before the lookup so "my" or "should" never pick one. */
export const STOP_WORDS = new Set(
  'a an the and or but of to in on at by for from with without my your our their his her its me you we they it is are was were be been do does did can could should would will shall may might must not no yes this that these those there here what when where who how why i am as if so than then up down out off over into onto about after before again all any some each more most other such only own same too very just also'.split(' '),
);

/** The emoji for a lowercase word, or undefined. */
export function lookup(word: string): string | undefined {
  return Object.hasOwn(CORE, word) ? CORE[word] : undefined;
}
