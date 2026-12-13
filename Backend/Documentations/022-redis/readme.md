# Setting Up Redis in a Node.js Express Project

This guide shows how to connect an Express application to Redis and cache a slow result for 30 seconds.

## Prerequisites

- [Node.js](https://nodejs.org/)
- A running Redis server or a [Redis Cloud](https://redis.io/cloud/) database
- An Express project

## 1. Install Required Packages

```bash
npm install express ioredis dotenv
```

This example uses `ioredis`, which is already used in `app.js`. Redis currently recommends [node-redis](https://redis.io/docs/latest/develop/clients/nodejs/) for new Node.js projects; use its guide if starting a new integration.

## 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
REDIS_HOST=your-redis-host
REDIS_PORT=your-redis-port
REDIS_PASSWORD=your-redis-password
```

Keep `.env` out of version control. If a Redis password has been committed or shared, rotate it in your Redis provider dashboard and replace it with the new value.

## 3. Connect to Redis

At the top of `app.js`, load environment variables and create the Redis connection:

```javascript
require('dotenv').config();
const express = require('express');
const Redis = require('ioredis');

const app = express();
const redisClient = new Redis({
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
  password: process.env.REDIS_PASSWORD,
});

redisClient.on('error', (error) => {
  console.error('Redis connection error:', error);
});

redisClient.on('connect', () => {
  console.log('Redis connected');
});
```

## 4. Cache a Route Result

Check Redis before calculating the result. If the key is missing, calculate it and save it with an expiry:

```javascript
function getData() {
  let sum = 0;
  for (let i = 0; i < 100000; i++) {
    sum += i;
  }
  return sum;
}

app.get('/api/data', async (req, res, next) => {
  try {
    const cachedData = await redisClient.get('data:sum');

    if (cachedData !== null) {
      return res.json({ data: Number(cachedData), cached: true });
    }

    const data = getData();
    await redisClient.set('data:sum', String(data), 'EX', 30);
    res.json({ data, cached: false });
  } catch (error) {
    next(error);
  }
});
```

The `EX` option sets the key's time to live in seconds. On later requests, Redis returns the cached value until the key expires.

## 5. Start the Application

```bash
node app.js
```

Open `http://localhost:3000/api/data`. The first request calculates the result; requests within 30 seconds read it from Redis.

For more details, refer to the [Redis Node.js guide](https://redis.io/docs/latest/develop/clients/nodejs/) and [ioredis documentation](https://github.com/redis/ioredis).
