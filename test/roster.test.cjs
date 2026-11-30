const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { test } = require('node:test');
const ethers = require('../web/ethers.umd.min.js');

const source = readFileSync(new URL('../web/app.js', `file:///${__filename.replaceAll('\\', '/')}`), 'utf8');
const rosterCode = source.slice(source.indexOf('  const rosterInputs ='), source.indexOf('  function setupSheet()'));
const createCode = source.slice(source.indexOf('  async function createFlow()'), source.indexOf('  function openRoundFlow()'));
class Element {
  constructor(tag = 'div') { this.tag = tag; this.children = []; this.events = {}; this.value = ''; }
  appendChild(el) { this.children.push(el); }
  replaceChildren() { this.children = []; }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, fn) { this.events[name] = fn; }
  focus() { this.focused = true; }
  querySelectorAll(tag) { return this.children.flatMap(el => [ ...(el.tag === tag ? [el] : []), ...el.querySelectorAll(tag)]); }
}
function harness(fixed = false) {
  const nodes = Object.fromEntries(['rosterFields', 'rosterCount', 'btnCreate', 'btnAddMember', 'btnUseWallet'].map(id => [id, new Element()]));
  const wallet = ethers.getAddress('0x' + '1'.padStart(40, '0'));
  const sent = [], errors = [];
  const context = vm.createContext({
    MIN_MEMBERS: 2, MAX_MEMBERS: 6, ST_NONE: 0, S: {}, connected: true, me: wallet,
    $: id => nodes[id] || nodes.rosterFields.querySelectorAll('input').find(input => input.id === id), document: { createElement: tag => new Element(tag) },
    nm: i => '스터디원 ' + String.fromCharCode(65 + i), ethers,
    same: (a, b) => a.toLowerCase() === b.toLowerCase(),
    msg: text => errors.push(text), tx: async (label, send) => send(),
    escrow: {
      interface: new ethers.Interface([`function createStudy(address[${fixed ? '6' : ''}] roster)`]),
      createStudy: async addresses => sent.push([...addresses]),
    },
  });
  vm.runInContext(rosterCode + '\n' + createCode + '\nsetupRoster();', context);
  return {
    context, nodes, sent, errors, wallet,
    inputs: () => nodes.rosterFields.querySelectorAll('input'),
    add: () => nodes.btnAddMember.events.click(),
    fill(count) {
      while (nodes.rosterFields.querySelectorAll('input').length < count) nodes.btnAddMember.events.click();
      nodes.rosterFields.querySelectorAll('input').forEach((input, i) => { input.value = ' 0x' + (i + 1).toString(16).padStart(40, '0') + ' '; });
    },
    submit: () => vm.runInContext('createFlow()', context),
  };
}
test('starts with two members and caps repeated addition at six', () => {
  const h = harness();
  assert.equal(h.inputs().length, 2);
  assert.equal(h.nodes.rosterCount.textContent, '2 / 6명');
  for (let i = 0; i < 7; i++) h.add();
  assert.equal(h.inputs().length, 6);
  assert.equal(h.nodes.btnAddMember.disabled, true);
  assert.equal(h.nodes.btnCreate.textContent, '이 6명으로 스터디 등록');
});
test('removing an additional member preserves all other addresses and unlocks add', () => {
  const h = harness(); h.fill(6);
  const before = h.inputs().map(el => el.value);
  h.nodes.rosterFields.children[2].querySelectorAll('button')[0].events.click();
  assert.deepEqual(h.inputs().map(el => el.value), before.filter((_, i) => i !== 2));
  assert.notEqual(h.inputs()[0].readOnly, true);
  assert.equal(h.nodes.btnAddMember.disabled, false);
  while (h.inputs().length > 2) h.nodes.rosterFields.children[2].querySelectorAll('button')[0].events.click();
  assert.equal(h.nodes.rosterFields.querySelectorAll('button').length, 0);
});
test('dynamic backend ABI receives exactly the selected 2 to 6 addresses', async () => {
  for (let count = 2; count <= 6; count++) {
    const h = harness(); h.fill(count); await h.submit();
    assert.equal(h.errors.length, 0); assert.equal(h.sent.length, 1);
    assert.equal(h.sent[0].length, count); assert.equal(h.sent[0][0], h.wallet);
  }
});
test('existing fixed-six ABI blocks smaller rosters before any transaction, still permits six', async () => {
  for (let count = 2; count <= 6; count++) {
    const h = harness(true); h.fill(count); await h.submit();
    assert.equal(h.sent.length, count === 6 ? 1 : 0);
    if (count < 6) assert.match(h.errors[0], /6명 등록만 지원/);
  }
});
test('fixed-six contract limitation is visible before submission and follows roster size', () => {
  const h = harness(true);
  assert.match(vm.runInContext('rosterBackendNotice(rosterSize())', h.context), /2명으로는 아직 등록·예치/);
  h.fill(6);
  assert.match(vm.runInContext('rosterBackendNotice(rosterSize())', h.context), /6명으로 등록할 수/);
  const dynamic = harness();
  assert.equal(vm.runInContext('rosterBackendNotice(2)', dynamic.context), '');
});
test('blank, invalid, duplicate and zero addresses never submit', async () => {
  for (const kind of ['blank', 'invalid', 'duplicate', 'zero']) {
    const h = harness(); h.fill(2);
    if (kind === 'blank') h.inputs()[1].value = '';
    if (kind === 'invalid') h.inputs()[1].value = '0x123';
    if (kind === 'duplicate') h.inputs()[1].value = h.wallet.toUpperCase().replace('0X', '0x');
    if (kind === 'zero') h.inputs()[1].value = ethers.ZeroAddress;
    await h.submit(); assert.equal(h.sent.length, 0, kind); assert.equal(h.errors.length, 1, kind);
  }
});
test('first address is editable and need not equal the connected wallet', async () => {
  const h = harness(); h.fill(2);
  const other = '0x' + '3'.padStart(40, '0');
  h.inputs()[0].value = other;
  h.add();
  assert.equal(h.inputs()[0].value, other);
  h.nodes.rosterFields.children[2].querySelectorAll('button')[0].events.click();
  await h.submit();
  assert.equal(h.errors.length, 0);
  assert.equal(h.sent[0][0], other);
});
test('wallet import reads the currently connected account each time', () => {
  const h = harness();
  h.nodes.btnUseWallet.events.click();
  assert.equal(h.inputs()[0].value, h.wallet);
  const next = '0x' + '4'.padStart(40, '0');
  h.context.me = next;
  h.nodes.btnUseWallet.events.click();
  assert.equal(h.inputs()[0].value, next);
  h.context.connected = false;
  h.nodes.btnUseWallet.events.click();
  assert.equal(h.inputs()[0].value, next);
  assert.match(h.errors[0], /먼저 연결/);
});
