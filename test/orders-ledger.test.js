'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function makeDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function customerDb() {
  return {
    nextSettlementId: 501,
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200
    }],
    settlements: []
  };
}

test('FIXED BEHAVIOUR: orders.list sorts DD/MM/YYYY dates newest first', function () {
  var result = orders.list(makeDb());
  assert.deepEqual(result.map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('FIXED BEHAVIOUR: orders.list from picker date includes dates on or after it', function () {
  var result = orders.list(makeDb(), { from: '2022-01-30' });
  assert.deepEqual(result.map(function (order) { return order.date; }), ['15/03/2022', '30/01/2022']);
});

test('FIXED BEHAVIOUR: orders.list to picker date includes dates on or before it', function () {
  var result = orders.list(makeDb(), { to: '2022-03-15' });
  assert.deepEqual(result.map(function (order) { return order.date; }), ['15/03/2022', '30/01/2022', '28/12/2021']);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey swaps picker date components without validating', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 31-99-2022 '), '2022/99/31');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey(null), '');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces Meera balance by 500', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, 500);
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIXED BEHAVIOUR: string settlement is converted before updating totalSettled', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected', function () {
  for (var amount of [0, -1]) {
    var db = customerDb();
    var result = ledger.recordSettlement(db, 7, amount);
    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.settlements.length, 0);
  }
});

test('FIXED BEHAVIOUR: non-numeric settlement is rejected without changing ledger totals', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, 'not-a-number');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, undefined);
  assert.equal(db.settlements.length, 0);
});

test('CORRECT BEHAVIOUR: orders.list sorts real dates newest first and filters picker ranges', function () {
  var db = makeDb();
  assert.deepEqual(orders.list(db).map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
  assert.deepEqual(orders.list(db, { from: '2022-01-30' }).map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022'
  ]);
  assert.deepEqual(orders.list(db, { to: '2022-01-30' }).map(function (order) { return order.date; }), [
    '30/01/2022', '28/12/2021'
  ]);
  assert.deepEqual(orders.list(db, { from: '2022-01-30', to: '2022-03-15' }).map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022'
  ]);
});

test('CORRECT BEHAVIOUR: settlement coerces numeric strings and rejects invalid amounts', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);

  for (var amount of [0, -1, 'not-a-number']) {
    var invalidDb = customerDb();
    var invalidResult = ledger.recordSettlement(invalidDb, 7, amount);
    assert.equal(invalidResult.ok, false);
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
    assert.equal(invalidDb.settlements.length, 0);
  }
});
