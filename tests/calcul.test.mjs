// Tests du calcul des ordres de passage (node --test tests/).
// Le calcul reste dans index.html (outil en un seul fichier) : le test en extrait le script
// de calcul, sans l'interface, et l'exécute dans un bac à sable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const debut = html.lastIndexOf("'use strict';");
const fin = html.indexOf("const drop = $('#drop')");
assert.ok(debut > 0 && fin > debut, 'script de calcul introuvable dans index.html');
const code = html.slice(debut, fin) + `
;globalThis.__calc = { generate, exempleDonnees, parseHM, matchParent, splitNames: typeof splitNames === 'function' ? splitNames : null,
  ST_OK, SEUL, DELEG, ST_RAP, ST_FULL, setData: d => { DATA = d; }, getData: () => DATA };`;

function charger() {
  const ctx = { console, Map, Set, Math, Date, Number, String, Array, JSON, RegExp, Intl, CSS: { escape: s => String(s) } };
  ctx.globalThis = ctx;
  ctx.document = { querySelector: () => null, querySelectorAll: () => [] };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.__calc;
}

const OPTIONS = (divs, extra = {}) => ({
  len: 6, marge: 1, pre1: 15 * 60 + 30, pre2: 16 * 60 + 30, reserveDel: true, delMode: 'apres',
  mini1: 15 * 60, mini2: 15 * 60 + 30, divs, ...extra,
});

// Remet les statuts initiaux comme le fait run()
function statutsInitiaux(C, data) {
  data.persons.forEach(p => {
    if (p.norv) p.status = C.SEUL; else if (!p.av.size) p.status = C.ST_RAP; else p.status = C.ST_OK;
  });
}

function calculExemple(extra) {
  const C = charger();
  const data = C.exempleDonnees();
  C.setData(data);
  statutsInitiaux(C, data);
  const divs = [{ name: '3A', date: 'Soirée 1', parents: [] }, { name: '3B', date: 'Soirée 1', parents: [] }];
  return { C, data, res: C.generate(OPTIONS(divs, extra)) };
}

const familles = (res, cls) => res.plan[cls].fam.filter(c => c.cell && c.cell !== 'DEL');

test('chaque famille placée l’est une seule fois, dans une plage où elle est disponible', () => {
  const { C, data, res } = calculExemple();
  for (const cls of ['3A', '3B']) {
    const vus = new Map();
    for (const c of familles(res, cls)) {
      const p = c.cell;
      assert.equal(p.cls, cls, `${p.nom} placé dans la mauvaise division`);
      assert.ok(!vus.has(p.id), `${p.nom} placé deux fois`);
      vus.set(p.id, c);
      assert.ok(p.av.has(c.b), `${p.nom} placé hors de ses disponibilités`);
    }
    for (const p of data.persons.filter(x => x.cls === cls && x.status === C.ST_OK)) {
      assert.ok(vus.has(p.id), `${p.nom} a le statut « Placé » sans créneau`);
    }
  }
});

test('les créneaux ne se chevauchent pas et durent la longueur choisie', () => {
  const { res } = calculExemple();
  for (const cls of ['3A', '3B']) {
    const fam = res.plan[cls].fam;
    for (const c of fam) assert.equal(c.end - c.start, 6);
    const parPlage = new Map();
    fam.forEach(c => { if (!parPlage.has(c.b)) parPlage.set(c.b, []); parPlage.get(c.b).push(c); });
    for (const cases of parPlage.values()) {
      cases.sort((a, b) => a.start - b.start);
      for (let i = 1; i < cases.length; i++) assert.ok(cases[i].start >= cases[i - 1].end, 'créneaux qui se chevauchent');
    }
  }
});

test('les fratries d’une même division passent à la suite', () => {
  const { data, res } = calculExemple();
  const freres = data.persons.filter(p => p.tel === data.persons[5].tel && p.cls === '3A');
  assert.equal(freres.length, 2, 'l’exemple doit contenir une fratrie');
  const cases = familles(res, '3A').filter(c => freres.includes(c.cell));
  assert.equal(cases.length, 2, 'les deux enfants de la fratrie doivent être placés');
  assert.equal(cases[0].b, cases[1].b, 'fratrie répartie sur deux plages');
  assert.equal(Math.abs(cases[0].k - cases[1].k), 1, 'fratrie non consécutive');
});

test('les familles sans rendez-vous passent seules en début de soirée', () => {
  const { C, data, res } = calculExemple();
  for (const cls of ['3A', '3B']) {
    const seuls = data.persons.filter(p => p.cls === cls && p.norv);
    const pre = res.plan[cls].pre.map(c => c.cell).filter(Boolean);
    for (const p of seuls) {
      assert.ok(pre.includes(p), `${p.nom} absent du début de soirée`);
      assert.ok(!familles(res, cls).some(c => c.cell === p), `${p.nom} placé aussi avec les familles`);
    }
    for (const c of res.plan[cls].pre) assert.ok(c.start >= 15 * 60 + 30 && c.end <= 16 * 60 + 30);
  }
});

test('une famille sans disponibilité est à rappeler', () => {
  const { C, data, res } = calculExemple();
  const sans = data.persons.filter(p => !p.norv && !p.av.size);
  assert.ok(sans.length > 0);
  for (const p of sans) {
    assert.equal(p.status, C.ST_RAP);
    assert.ok(!familles(res, p.cls).some(c => c.cell === p));
  }
});

test('« à partir de » : jamais de créneau avant l’heure indiquée', () => {
  const C = charger();
  const data = C.exempleDonnees();
  const p = data.persons[0];
  p.av = new Set([4, 5]);
  p.after = 19 * 60 + 30;
  C.setData(data);
  statutsInitiaux(C, data);
  const res = C.generate(OPTIONS([{ name: '3A', date: 'S', parents: [] }, { name: '3B', date: 'S', parents: [] }]));
  const c = familles(res, '3A').find(x => x.cell === p);
  if (c) assert.ok(c.start >= 19 * 60 + 30, `créneau à ${c.start} avant 19h30`);
  else assert.notEqual(p.status, C.ST_OK, 'sans créneau, la famille doit être signalée');
});

test('le calcul est reproductible', () => {
  const a = calculExemple().res, b = calculExemple().res;
  const resume = r => ['3A', '3B'].map(cls => r.plan[cls].fam.map(c => (c.cell && c.cell.id != null ? c.cell.id : String(c.cell))).join(',')).join('|');
  assert.equal(resume(a), resume(b));
});

test('lecture des heures et repérage des parents délégués', () => {
  const C = charger();
  assert.equal(C.parseHM('16h30'), 16 * 60 + 30);
  assert.equal(C.parseHM('9:05'), 9 * 60 + 5);
  const eleve = { nom: 'DUPONT-MARTIN Léa' };
  assert.ok(C.matchParent('Mme Dupont', eleve), 'nom composé reconnu');
  assert.ok(!C.matchParent('M. Durand', eleve), 'autre nom refusé');
});
