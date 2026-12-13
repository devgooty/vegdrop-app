'use strict';

const mongoose = require('mongoose');

/**
 * "Tell me when this is back": one row per customer and product.
 *
 * Nothing watches stock writes to fire these. Stock comes back through at
 * least four paths (vendor restock, product edit, a cancelled order's
 * restock, a refused checkout's rollback), and a hook on each is four places
 * to forget the next one. Instead the customer's app claims ready alerts
 * when it opens (`POST /api/stock-alerts/claim`), which reads the product's
 * stock at that moment — correct for every path, including ones not yet
 * written. A claimed alert is deleted: it has done its job.
 */
const stockAlertSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

stockAlertSchema.index({ user: 1, product: 1 }, { unique: true });
stockAlertSchema.index({ product: 1 });

module.exports = mongoose.models.StockAlert || mongoose.model('StockAlert', stockAlertSchema);
