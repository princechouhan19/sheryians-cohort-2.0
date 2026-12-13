# Razorpay Payment Integration with Express.js

This guide shows a basic Razorpay Checkout flow: create an order on the server, open Checkout in the browser, and verify the returned payment signature on the server.

## Prerequisites

- [Node.js](https://nodejs.org/)
- A Razorpay account with API keys
- An Express project (MongoDB is optional if you want to save payment records)

## 1. Install Required Packages

```bash
npm install express dotenv razorpay
```

## 2. Configure Environment Variables

Create a `.env` file in the project root and add your test keys from the Razorpay Dashboard:

```env
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
```

Keep the key secret on the server. The Checkout page may receive the key ID, but never send the key secret to the browser.

## 3. Create an Order on the Server

In `app.js`, configure Razorpay and add a route that creates the order. The amount must be calculated and validated on your server; Razorpay expects it in the smallest currency unit (for INR, paise).

```javascript
require('dotenv').config();
const express = require('express');
const Razorpay = require('razorpay');

const app = express();
app.use(express.json());

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

app.post('/api/payment/orders', async (req, res) => {
  try {
    // In a real application, calculate this from a product in your database.
    const amount = 50000;
    const order = await razorpay.orders.create({ amount, currency: 'INR' });
    res.json(order);
  } catch (error) {
    console.error('Order creation failed:', error);
    res.status(500).json({ error: 'Could not create order' });
  }
});
```

## 4. Add Razorpay Checkout to the Frontend

Load the Checkout script in your HTML page:

```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

Create an order first, then pass the order details to Checkout. After payment, send the response to your server for verification:

```javascript
async function pay() {
  const response = await fetch('/api/payment/orders', { method: 'POST' });
  const order = await response.json();

  const checkout = new Razorpay({
    key: 'YOUR_RAZORPAY_KEY_ID',
    amount: order.amount,
    currency: order.currency,
    name: 'Your Company',
    order_id: order.id,
    handler: async (payment) => {
      const verification = await fetch('/api/payment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: payment.razorpay_order_id,
          razorpay_payment_id: payment.razorpay_payment_id,
          razorpay_signature: payment.razorpay_signature,
        }),
      });

      if (!verification.ok) throw new Error('Payment verification failed');
      alert('Payment verified');
    },
  });

  checkout.open();
}
```

## 5. Verify the Payment Signature on the Server

Add this route to `app.js`. The signature uses the order ID originally created by your server, followed by the payment ID. Compare signatures with a timing-safe check.

```javascript
const crypto = require('crypto');

app.post('/api/payment/verify', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ error: 'Missing payment details' });
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expected = Buffer.from(expectedSignature, 'hex');
  const received = Buffer.from(razorpay_signature, 'hex');
  const isValid = expected.length === received.length && crypto.timingSafeEqual(expected, received);

  if (!isValid) return res.status(400).json({ error: 'Invalid payment signature' });
  res.json({ status: 'verified' });
});
```

Signature verification confirms the Checkout response matches the order and payment IDs. For fulfillment, also check the payment's status and handle payment events with webhooks so asynchronous or delayed updates are covered.

## 6. Start the Application

Add this at the end of `app.js`:

```javascript
app.listen(3000, () => console.log('Server running on http://localhost:3000'));
```

```bash
node app.js
```

Use Razorpay test keys while developing. For production configuration and webhook handling, see the [Razorpay Standard Checkout integration guide](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [Node.js SDK documentation](https://github.com/razorpay/razorpay-node).
