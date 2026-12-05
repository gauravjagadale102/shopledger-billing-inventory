'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

var cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001 mixed 5% and 12% slabs without coupon',
    order: { id: 1001, coupon: '', items: [
      { name: 'Rice', price: 100, qty: 2, hsn: '1006', gstRate: 5 },
      { name: 'Ghee', price: 200, qty: 1, hsn: '0405', gstRate: 12 }
    ] },
    invoiceExpected: { subtotal: 400, discount: 0, tax: 34, cgst: 17, sgst: 17, total: 434, gstPercents: [5, 12], lineTaxes: [10, 24] },
    checkoutExpected: { subtotal: 400, discount: 0, tax: 34, total: 434 }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002 SAVE10 checkout discount and post-discount GST',
    order: { id: 1002, coupon: 'SAVE10', items: [
      { name: 'Rice', price: 500, qty: 1, hsn: '1006', gstRate: 5 },
      { name: 'Ghee', price: 300, qty: 1, hsn: '0405', gstRate: 12 }
    ] },
    invoiceExpected: { subtotal: 800, discount: 80, tax: 54.9, cgst: 27.45, sgst: 27.45, total: 774.9, gstPercents: [5, 12], lineTaxes: [22.5, 32.4] },
    checkoutExpected: { subtotal: 800, discount: 80, tax: 54.9, total: 774.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004 SAVE10 applies the ₹150 coupon cap',
    order: { id: 1004, coupon: 'SAVE10', items: [
      { name: 'Rice', price: 1000, qty: 1, hsn: '1006', gstRate: 5 },
      { name: 'Ghee', price: 1240, qty: 1, hsn: '0405', gstRate: 12 }
    ] },
    invoiceExpected: { subtotal: 2240, discount: 150, tax: 185.49, cgst: 92.75, sgst: 92.74, total: 2275.49, gstPercents: [5, 12], lineTaxes: [46.65, 138.84] },
    checkoutExpected: { subtotal: 2240, discount: 150, tax: 185.49, total: 2275.49 }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 all 18% slab without coupon',
    order: { id: 1008, coupon: '', items: [
      { name: 'Tea', price: 250, qty: 2, hsn: '0902', gstRate: 18 },
      { name: 'Coffee', price: 150, qty: 1, hsn: '0901', gstRate: 18 }
    ] },
    invoiceExpected: { subtotal: 650, discount: 0, tax: 117, cgst: 58.5, sgst: 58.5, total: 767, gstPercents: [18, 18], lineTaxes: [90, 27] },
    checkoutExpected: { subtotal: 650, discount: 0, tax: 117, total: 767 }
  }
];

test('invoice and checkout calculations for representative orders', async function (t) {
  for (var i = 0; i < cases.length; i++) {
    var entry = cases[i];
    await t.test(entry.name, function () {
      var figures = invoice.computeInvoiceFigures(entry.order);
      var totals = pricing.computeTotals(entry.order.items, entry.order.coupon);
      assert.deepEqual({
        subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax,
        cgst: figures.cgst, sgst: figures.sgst, total: figures.total,
        gstPercents: figures.rows.map(function (row) { return row.gstPercent; }),
        lineTaxes: figures.rows.map(function (row) { return row.lineTax; })
      }, entry.invoiceExpected);
      assert.deepEqual({ subtotal: totals.subtotal, discount: totals.discount, tax: totals.tax, total: totals.total }, entry.checkoutExpected);
    });
  }
});


test('CORRECT BEHAVIOUR: invoice matches checkout subtotal, coupon, and post-discount GST', async function (t) {
  for (var i = 0; i < cases.length; i++) {
    var entry = cases[i];
    await t.test('order #' + entry.order.id, function () {
      var figures = invoice.computeInvoiceFigures(entry.order);
      var totals = pricing.computeTotals(entry.order.items, entry.order.coupon);
      assert.deepEqual({
        subtotal: figures.subtotal,
        discount: figures.discount,
        tax: figures.tax,
        cgst: figures.cgst,
        sgst: figures.sgst,
        total: figures.total,
        gstPercents: figures.rows.map(function (row) { return row.gstPercent; }),
        lineTaxes: figures.rows.map(function (row) { return row.lineTax; })
      }, {
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        cgst: totals.cgst,
        sgst: totals.sgst,
        total: totals.total,
        gstPercents: totals.lines.map(function (line) { return line.gstPercent; }),
        lineTaxes: totals.lines.map(function (line) { return line.tax; })
      });
    });
  }
});

