/**
 * Rutas y Estrategias OAuth
 * (Registro automático o vinculación por proveedor OAuth)
 */
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { Strategy as TwitterStrategy } from 'passport-twitter';
import { Strategy as InstagramStrategy } from 'passport-instagram';
import { Strategy as LinkedInStrategy } from 'passport-linkedin-oauth2';
import pool from './db.js';

const verificarOAuth = (provider) => async (_accessToken, _refreshToken, profile, done) => {
  try {
    const email = profile.emails?.[0]?.value || null;
    const [rows] = await pool.query(
      'SELECT * FROM usuarios WHERE (oauth_provider = ? AND oauth_id = ?) OR (email IS NOT NULL AND email = ?) LIMIT 1',
      [provider, profile.id, email]
    );

    if (rows.length > 0) return done(null, rows[0]);

    const username = `${provider}_${profile.id}`.slice(0, 50);
    const [res] = await pool.query(
      'INSERT INTO usuarios (username, email, oauth_provider, oauth_id) VALUES (?, ?, ?, ?)',
      [username, email, provider, profile.id]
    );

    const [nuevo] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [res.insertId]);
    done(null, nuevo[0]);
  } catch (err) {
    done(err, null);
  }
};

passport.use(new GoogleStrategy({ 
  clientID: process.env.GOOGLE_ID, 
  clientSecret: process.env.GOOGLE_SECRET, 
  callbackURL: '/api/auth/google/callback' }, 
  verificarOAuth('google')));
passport.use(new GitHubStrategy({ clientID: process.env.GITHUB_ID, clientSecret: process.env.GITHUB_SECRET, callbackURL: '/api/auth/github/callback' }, verificarOAuth('github')));
passport.use(new FacebookStrategy({ clientID: process.env.FB_ID, clientSecret: process.env.FB_SECRET, callbackURL: '/api/auth/facebook/callback', profileFields: ['id', 'emails', 'name'] }, verificarOAuth('facebook')));
passport.use(new TwitterStrategy({ consumerKey: process.env.TW_KEY, consumerSecret: process.env.TW_SECRET, callbackURL: '/api/auth/twitter/callback' }, verificarOAuth('twitter')));
passport.use(new InstagramStrategy({ clientID: process.env.IG_ID, clientSecret: process.env.IG_SECRET, callbackURL: '/api/auth/instagram/callback' }, verificarOAuth('instagram')));
passport.use(new LinkedInStrategy({ clientID: process.env.LI_ID, clientSecret: process.env.LI_SECRET, callbackURL: '/api/auth/linkedin/callback', scope: ['r_emailaddress', 'r_liteprofile'] }, verificarOAuth('linkedin')));

export default passport;
