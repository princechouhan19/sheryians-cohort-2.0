const express = require('express');
const app = express();
require('dotenv').config();
const Redis = require('ioredis');

const redisClient = new Redis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    password: process.env.REDIS_PASSWORD,
});

redisClient.on('error', (error) => {
    console.error('Redis connection error:', error);
});

redisClient.on('connect', () => {
    console.log('Redis Connected')
})


function getData() {
    console.time('getData')
    let sum = 0
    for (let i = 0; i < 100000; i++) {
        sum += i
    }
    console.timeEnd('getData')
    return sum
}


app.get('/', (req, res) => {
    res.send('Hello World')
})

app.get('/api/data', async (req, res, next) => {
    try {
    const cachedData = await redisClient.get("chacha")

    if (cachedData) {
        return res.send(`Data: ${cachedData}`)
    }

    const data = getData()
    await redisClient.set("chacha", data, "EX", 30)
    res.send(`Data: ${data}`)
    } catch (error) {
        next(error)
    }
})


app.listen(3000, () => {
    console.log(`Server is running http://localhost:3000`);
});
