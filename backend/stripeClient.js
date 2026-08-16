const Stripe = require('stripe');

// No explicit apiVersion pin — uses the SDK's own pinned default (stripe v22.4.0 ->
// 2026-07-29.dahlia at time of writing). STRIPE_SECRET_KEY is a test-mode key
// (sk_test_...) for the entirety of this brief; live keys are a founder-only,
// founder-executed swap (CLAUDE.md Phase 6b §6 go-live checklist).
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

module.exports = { stripe };
