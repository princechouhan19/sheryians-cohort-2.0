# Google OAuth with Passport.js

This guide shows how to let a user sign in with Google in an Express application using Passport's Google OAuth 2.0 strategy.

## Prerequisites

- [Node.js](https://nodejs.org/)
- A Google account and a project in the [Google Cloud Console](https://console.cloud.google.com/)
- An Express application

## 1. Create OAuth Credentials

1. In Google Cloud Console, open **Google Auth Platform** and configure the app details and audience.
2. If the app is in testing mode, add the accounts that will test it.
3. Open **Clients**, create an OAuth client, and choose **Web application**.
4. Add this exact authorized redirect URI: `http://localhost:3000/auth/google/callback`.
5. Save the client ID and client secret. For deployment, register the HTTPS callback URI used by your production server too.

The callback URI in your app must exactly match the URI registered in Google Cloud Console, including scheme, path, and trailing slash.

## 2. Install Packages

```bash
npm install express express-session passport passport-google-oauth20 dotenv
```

## 3. Set Environment Variables

Create a `.env` file in the project root:

```env
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
SESSION_SECRET=use-a-long-random-secret
```

Keep the client secret and session secret on the server, and make sure `.env` is in `.gitignore`.

## 4. Configure Passport and Express

Create `app.js`:

```javascript
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');

const app = express();

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
}));
app.use(passport.initialize());
app.use(passport.session());

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: 'http://localhost:3000/auth/google/callback',
}, (accessToken, refreshToken, profile, done) => {
  // In a real application, find or create the user in your database here.
  done(null, profile);
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

app.get('/', (req, res) => {
  res.send(req.user ? `Signed in as ${req.user.displayName}` : '<a href="/auth/google">Sign in with Google</a>');
});

app.get('/auth/google', passport.authenticate('google', {
  scope: ['profile', 'email'],
}));

app.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/' }),
  (req, res) => res.redirect('/'),
);

app.listen(3000, () => console.log('Server running at http://localhost:3000'));
```

This example stores the profile in the session for demonstration. For an application, store a user ID in the session, use a persistent session store, and configure secure cookies and HTTPS in production.

## 5. Run the Application

```bash
node app.js
```

Open `http://localhost:3000` and select **Sign in with Google**.

For current credential setup and redirect URI requirements, refer to [Google's OAuth web server guide](https://developers.google.com/identity/protocols/oauth2/web-server) and [Passport Google OAuth 2.0](https://www.passportjs.org/packages/passport-google-oauth20/).
