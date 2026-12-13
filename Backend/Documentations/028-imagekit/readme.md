# Setting Up ImageKit in a Node.js Express Project

This guide will walk you through the steps to set up ImageKit in a Node.js Express project for uploading and delivering images.

## Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/)
- [npm](https://www.npmjs.com/)
- An [Express](https://expressjs.com/) project (you can set one up by following the [Express documentation](https://expressjs.com/en/starter/installing.html))
- An [ImageKit](https://imagekit.io/) account

## 1. Install Required Packages

First, navigate to your project directory and install the necessary npm packages:

```bash
npm install express dotenv @imagekit/nodejs multer
```

- `express`: Web framework for Node.js.
- `dotenv`: Module to load environment variables from a `.env` file into `process.env`.
- `@imagekit/nodejs`: Official ImageKit SDK for Node.js.
- `multer`: Middleware for handling `multipart/form-data`, which is primarily used for uploading files.

## 2. Set Up ImageKit Account

1. Go to [ImageKit](https://imagekit.io/), sign up, and log in.
2. Open **Developer options >> API keys** in your ImageKit dashboard.
3. Copy your **Private Key**. It is used by the server to authenticate uploads.

Keep the private key on your server. Do not put it in frontend code or commit it to your repository.

## 3. Configure Environment Variables

Create a `.env` file in the root of your project and add the following variable:

```plaintext
IMAGEKIT_PRIVATE_KEY=your_private_key
```

Replace `your_private_key` with the private key from your ImageKit dashboard. Make sure `.env` is included in your `.gitignore` file.

## 4. Set Up ImageKit in Your Project

Create a new file called `imagekitConfig.js` in your project's `config` directory (or any directory you prefer) and add the following code:

```javascript
require('dotenv').config();
const ImageKit = require('@imagekit/nodejs');

const imagekit = new ImageKit({
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
});

module.exports = imagekit;
```

## 5. Create a File Upload Route

In your `routes` directory, create a file called `upload.js` and add the following code:

```javascript
const express = require('express');
const multer = require('multer');
const { toFile } = require('@imagekit/nodejs');
const imagekit = require('../config/imagekitConfig');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

router.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please select an image to upload' });
  }

  try {
    const result = await imagekit.files.upload({
      file: await toFile(req.file.buffer, req.file.originalname),
      fileName: req.file.originalname,
    });

    res.json({
      message: 'Image uploaded successfully',
      fileId: result.fileId,
      url: result.url,
    });
  } catch (error) {
    console.error('ImageKit upload error:', error);
    res.status(500).json({ error: 'Failed to upload image' });
  }
});

module.exports = router;
```

The uploaded file is held in memory and sent to ImageKit. The route returns the uploaded file's `url` and `fileId`.

## 6. Integrate the Upload Route

In your main `app.js` or `server.js` file, add the following code to integrate the upload route:

```javascript
const express = require('express');
const uploadRoute = require('./routes/upload');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', uploadRoute);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

## 7. Test the Setup

Start your server:

```bash
node app.js
```

You can test the file upload by sending a `POST` request to `http://localhost:3000/api/upload` with an image file in the form-data with the key `image`.

## Conclusion

You have successfully set up ImageKit in your Node.js Express project. You can now upload images to ImageKit and use the returned URL in your application.

For more advanced features and configurations, refer to the [official ImageKit Node.js integration guide](https://imagekit.io/integrations/nodejs/) and [Node.js SDK documentation](https://github.com/imagekit-developer/imagekit-nodejs).
