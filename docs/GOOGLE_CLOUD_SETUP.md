# Google Cloud setup

MiniU needs **OAuth** (to act on your Google account) and, for instant email alerts, **Pub/Sub** (so Gmail can notify the backend). Takes about 15 minutes.

> Without Pub/Sub, MiniU still works. It checks Gmail every 5 minutes instead of instantly.

## 1. Enable the APIs

Google Cloud Console → **APIs & Services → Library**, then enable:

- Gmail API
- Google Calendar API
- Google Drive API
- Google Docs API
- Google Sheets API
- Cloud Pub/Sub API

## 2. OAuth consent screen

**APIs & Services → OAuth consent screen**

1. User type: **External** → Create.
2. App name `MiniU`, your support email, your developer email.
3. **Scopes**: add
   - `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`
   - `https://www.googleapis.com/auth/gmail.modify`
   - `https://www.googleapis.com/auth/calendar`
   - `https://www.googleapis.com/auth/drive.readonly`
   - `https://www.googleapis.com/auth/drive.file`
   - `https://www.googleapis.com/auth/documents`
   - `https://www.googleapis.com/auth/spreadsheets`
4. **Test users**: add every Google account that will sign in. Gmail scopes are "restricted", so while the app is unverified only test users can use it. That is fine for development and demos.

## 3. OAuth client

**APIs & Services → Credentials → Create credentials → OAuth client ID**

- Application type: **Web application** (the backend runs the OAuth flow, not the phone)
- Authorised redirect URIs:
  - `http://localhost:4000/api/auth/google/callback` (local)
  - `https://<your-render-app>.onrender.com/api/auth/google/callback` (production)

Copy the values into `backend/.env`:

```env
GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxx
GOOGLE_REDIRECT_URI=http://localhost:4000/api/auth/google/callback
```

## 4. Pub/Sub for real-time Gmail

1. **Pub/Sub → Topics → Create topic**, e.g. `miniu-gmail`.
2. On the topic → **Permissions → Add principal**:
   `gmail-api-push@system.gserviceaccount.com` with role **Pub/Sub Publisher**.
   (This is what lets Gmail publish to your topic.)
3. **Create subscription** on the topic:
   - Delivery type: **Push**
   - Endpoint: `https://<your-render-app>.onrender.com/api/webhooks/gmail?token=<PUBSUB_VERIFICATION_TOKEN>`
   - Acknowledgement deadline: 10s (MiniU acks right away and does the work in the background)
4. Add to `backend/.env`:

```env
GMAIL_PUBSUB_TOPIC=projects/<your-project-id>/topics/miniu-gmail
PUBSUB_VERIFICATION_TOKEN=<same random string as in the URL>
```

> Pub/Sub push needs a public HTTPS endpoint, so use your Render URL. When testing locally, use `ngrok http 4000` and put the ngrok URL in the subscription.

## 5. Check it works

1. Restart the backend. The log should say `google on`.
2. In the app tap **Continue with Google**, consent, and you land on Home.
3. Backend log: `Watch active for you@gmail.com until …`
4. Send yourself an email. Within a few seconds the log shows `Processed 1 new email(s)` and your phone gets the summary.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `redirect_uri_mismatch` | The URI in Credentials must match `GOOGLE_REDIRECT_URI` exactly |
| `access_denied` / "app not verified" | Add the account under **Test users** |
| No refresh token | Remove MiniU at myaccount.google.com/permissions and sign in again (MiniU always requests `prompt=consent`) |
| Watch fails with 403 | The topic is missing the `gmail-api-push@system.gserviceaccount.com` publisher role |
