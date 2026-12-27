/*
 * Who stands for whom in every piece set.
 * The figure sets follow the Turkish names of the pieces: şah (ruler), vezir
 * (vizier), kale (fortress), fil (elephant), at (horse), piyon (foot soldier).
 */
export const ORDER = ['k', 'q', 'r', 'b', 'n', 'p'];
export const ROLE = {
  k: { en: 'King', tr: 'Şah' }, q: { en: 'Queen', tr: 'Vezir' }, r: { en: 'Rook', tr: 'Kale' },
  b: { en: 'Bishop', tr: 'Fil' }, n: { en: 'Knight', tr: 'At' }, p: { en: 'Pawn', tr: 'Piyon' }
};
export const GALLERY_SETS = ['landmarks', 'soldiers', 'animals', 'royal', 'classic'];
export const SET_TEXT = {
  landmarks: { en: ['Landmarks', 'Six buildings, from Giza to Paris'], tr: ['Tarihi yapılar', 'Gize’den Paris’e altı yapı'] },
  soldiers: { en: ['Soldiers', 'An army under its sultan'], tr: ['Askerler', 'Sultanın komutasında bir ordu'] },
  animals: { en: ['Animals', 'The bishop is an elephant, as in Turkish'], tr: ['Hayvanlar', 'Fil gerçekten fil, at gerçekten at'] },
  royal: { en: ['Royal', 'Gold against obsidian'], tr: ['Kraliyet', 'Altına karşı obsidyen'] },
  classic: { en: ['Classic', 'Boxwood against ebony'], tr: ['Klasik', 'Şimşire karşı abanoz'] }
};
const staunton = { en: 'Staunton pattern', tr: 'Staunton biçimi' };
export const CAST = {
  landmarks: {
    k: { en: 'Hagia Sophia', tr: 'Ayasofya', note: { en: 'Istanbul, 537', tr: 'İstanbul, 537' } },
    q: { en: 'Eiffel Tower', tr: 'Eyfel Kulesi', note: { en: 'Paris, 1889', tr: 'Paris, 1889' } },
    r: { en: 'Galata Tower', tr: 'Galata Kulesi', note: { en: 'Istanbul, 1348', tr: 'İstanbul, 1348' } },
    b: { en: 'Big Ben', tr: 'Big Ben', note: { en: 'London, 1859', tr: 'Londra, 1859' } },
    n: { en: 'Tower of Pisa', tr: 'Pisa Kulesi', note: { en: 'Pisa, finished 1372', tr: 'Pisa, 1372’de bitti' } },
    p: { en: 'Pyramid of Giza', tr: 'Gize Piramidi', note: { en: 'Egypt, about 2560 BC', tr: 'Mısır, MÖ 2560 dolayı' } }
  },
  soldiers: {
    k: { en: 'Sultan', tr: 'Sultan', note: { en: 'Turban, robe and sceptre', tr: 'Kavuk, kaftan ve asa' } },
    q: { en: 'General', tr: 'Komutan', note: { en: 'Plumed helmet, sword raised', tr: 'Sorguçlu miğfer, kalkık kılıç' } },
    r: { en: 'Siege tower', tr: 'Kuşatma kulesi', note: { en: 'A rook on wheels', tr: 'Tekerlekli bir kale' } },
    b: { en: 'Archer', tr: 'Okçu', note: { en: 'Hooded, bow in hand', tr: 'Kukuletalı, yayı elinde' } },
    n: { en: 'Cavalry', tr: 'Süvari', note: { en: 'Horse and rider', tr: 'At ve binicisi' } },
    p: { en: 'Spearman', tr: 'Mızraklı', note: { en: 'Round shield and spear', tr: 'Yuvarlak kalkan ve mızrak' } }
  },
  animals: {
    k: { en: 'Lion', tr: 'Aslan', note: { en: 'Seated and crowned', tr: 'Oturan, taçlı aslan' } },
    q: { en: 'Eagle', tr: 'Kartal', note: { en: 'On its branch', tr: 'Dalında' } },
    r: { en: 'Bear', tr: 'Ayı', note: { en: 'As solid as a tower', tr: 'Kale gibi sağlam' } },
    b: { en: 'Elephant', tr: 'Fil', note: { en: 'Turkish for bishop: fil, elephant', tr: 'Adının hakkını veren taş' } },
    n: { en: 'Horse', tr: 'At', note: { en: 'Turkish for knight: at, horse', tr: 'Adının hakkını veren taş' } },
    p: { en: 'Penguin', tr: 'Penguen', note: { en: 'Eight of them in a row', tr: 'Yan yana sekiz tane' } }
  },
  royal: Object.fromEntries(ORDER.map((k) => [k, { en: ROLE[k].en, tr: ROLE[k].tr, note: staunton }])),
  classic: Object.fromEntries(ORDER.map((k) => [k, { en: ROLE[k].en, tr: ROLE[k].tr, note: staunton }]))
};
