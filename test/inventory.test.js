const test = require('node:test');
const assert = require('node:assert');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('CURRENT BEHAVIOUR: check rejects quantities above sellable stock', function () {
  const products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];

  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Widget is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: check accepts a zero quantity', function () {
  const products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];

  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('CORRECT BEHAVIOUR: check allows exactly the remaining sellable quantity but rejects more', function () {
  const products = [{ id: 1, name: 'Widget', stock: 4, reserved: 3 }];

  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.strictEqual(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
});

test('CORRECT BEHAVIOUR: cancelling a pending order restores stock exactly once', function () {
  const product = { id: 1, sku: 'SKU-1', name: 'Widget', hsn: '8471', price: 12.5, stock: 5, reserved: 2 };
  const db = {
    products: [product],
    orders: [{
      id: 1001,
      status: 'pending',
      paymentMode: 'cash',
      items: [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 2 }]
    }]
  };

  inventory.reserve(db.products, db.orders[0].items);
  assert.strictEqual(product.stock, 3);
  assert.strictEqual(orders.cancel(db, 1001, 'Customer changed mind').ok, true);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
  assert.strictEqual(orders.cancel(db, 1001, 'Second attempt').ok, false);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
});
